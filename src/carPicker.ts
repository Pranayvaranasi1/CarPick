import { BODY_TYPE_NAMES, type BodyType } from "./bodyTypes";
import { POPULAR_MAKES } from "./carMakes";
import { fetchModels, nhtsaCategories } from "./carModels";
import { makesFor, simplifyName, typesOfModel } from "./modelTypes";
import { OLDEST_YEAR, newestModelYear } from "./listing";

/** Dropdown value for "Other…", which reveals a text box. Can't clash with a real name. */
const OTHER = "__other__";

export type CarField = "year" | "make" | "model";

export interface CarPicker {
  /** The year, make and model as chosen or typed. */
  read(): Record<CarField, string>;
  /** The control currently showing for a field, for error highlighting and focus. */
  activeControl(field: CarField): HTMLElement;
  /** Reloads the Make and Model lists, after the type they're narrowed to has changed. */
  refreshModels(): void;
  reset(): void;
  /** Picks a year, make and model, as if chosen by hand; a model NHTSA doesn't list is typed in. */
  fill(year: number, make: string, model: string): Promise<void>;
}

/**
 * Wires up Year → Make → Model dropdowns, loading models for the chosen year and make
 * from NHTSA. wantedType narrows the Make and Model lists, such as to pickups once Pickups
 * is the type.
 */
export function setUpCarPicker(
  wantedType: () => BodyType | undefined = () => undefined,
): CarPicker {
  const yearSelect = element<HTMLSelectElement>("#year");
  const makeSelect = element<HTMLSelectElement>("#make");
  const makeOther = element<HTMLInputElement>("#make-other");
  const modelLabel = element<HTMLLabelElement>("#model-label");
  const modelSelect = element<HTMLSelectElement>("#model");
  const modelOther = element<HTMLInputElement>("#model-other");
  const modelNote = element<HTMLParagraphElement>("#model-note");

  const years: string[] = [];
  for (let year = newestModelYear(); year >= OLDEST_YEAR; year--)
    years.push(String(year));
  setOptions(yearSelect, "Choose year", years);
  setOptions(makeSelect, "Choose make", POPULAR_MAKES, true);

  /** Lists only the makes that sell the wanted type, keeping the chosen make if it does. */
  function refreshMakes(): void {
    const type = wantedType();
    const previous = makeSelect.value;
    setOptions(
      makeSelect,
      "Choose make",
      type ? makesFor(type) : POPULAR_MAKES,
      true,
    );
    makeSelect.value = [...makeSelect.options].some((o) => o.value === previous)
      ? previous
      : "";
    makeOther.hidden = makeSelect.value !== OTHER;
    if (makeOther.hidden) makeOther.value = "";
  }

  // Counts model lookups so a slow, outdated answer can't overwrite a newer one.
  let latestModelRequest = 0;
  let typingModel = false;
  /** Switches Model between its dropdown and a plain text box (when there's nothing to choose from). */
  function setModelTyping(typing: boolean, note = ""): void {
    typingModel = typing;
    modelSelect.hidden = typing;
    modelLabel.htmlFor = typing ? "model-other" : "model";
    modelOther.hidden = !typing && modelSelect.value !== OTHER;
    modelNote.textContent = note;
  }

  async function loadModels(): Promise<void> {
    const request = ++latestModelRequest;
    const year = yearSelect.value;
    const make = makeSelect.value;
    modelOther.value = "";

    if (make === OTHER) {
      setOptions(modelSelect, "Type the model", []);
      setModelTyping(true);
      return;
    }
    if (year === "" || make === "") {
      setOptions(modelSelect, "Choose year and make first", []);
      modelSelect.disabled = true;
      setModelTyping(false);
      return;
    }

    setOptions(modelSelect, "Loading models…", []);
    modelSelect.disabled = true;
    setModelTyping(false);
    try {
      const models = await fetchModels(make, year);
      if (request !== latestModelRequest) return;
      if (models.length === 0) {
        setModelTyping(
          true,
          `No ${year} ${make} models found. Type the model instead.`,
        );
        return;
      }
      const previous = modelSelect.value;
      const type = wantedType();
      const shown = type
        ? models.filter((model) =>
            typesOfModel(
              make,
              model,
              nhtsaCategories(make, year, model),
            ).includes(type),
          )
        : models;
      // "pickups" in a sentence, but "SUVs" keeps its capitals.
      const many = !type
        ? ""
        : type === "suv"
          ? BODY_TYPE_NAMES[type].many
          : BODY_TYPE_NAMES[type].many.toLowerCase();
      setOptions(
        modelSelect,
        shown.length > 0 ? "Choose model" : `No ${many}`,
        shown,
        true,
      );
      if (shown.includes(previous)) modelSelect.value = previous;
      modelSelect.disabled = false;
      setModelTyping(
        false,
        !type
          ? ""
          : shown.length > 0
            ? `Showing ${many} only.`
            : `CarPick doesn't know any ${year} ${make} ${many}. Pick another make or type, or choose Other… to type the model.`,
      );
    } catch {
      if (request !== latestModelRequest) return;
      setModelTyping(
        true,
        "Couldn't load models (are you online?). Type the model instead.",
      );
    }
  }

  yearSelect.addEventListener("change", () => void loadModels());
  makeSelect.addEventListener("change", () => {
    makeOther.hidden = makeSelect.value !== OTHER;
    makeOther.value = "";
    if (!makeOther.hidden) makeOther.focus();
    void loadModels();
  });
  modelSelect.addEventListener("change", () => {
    modelOther.hidden = modelSelect.value !== OTHER;
    modelOther.value = "";
    if (!modelOther.hidden) modelOther.focus();
  });

  void loadModels();

  return {
    read: () => ({
      year: yearSelect.value,
      make: makeSelect.value === OTHER ? makeOther.value : makeSelect.value,
      model:
        typingModel || modelSelect.value === OTHER
          ? modelOther.value
          : modelSelect.value,
    }),
    activeControl: (field) => {
      if (field === "year") return yearSelect;
      if (field === "make")
        return makeSelect.value === OTHER ? makeOther : makeSelect;
      return modelOther.hidden ? modelSelect : modelOther;
    },
    refreshModels: () => {
      refreshMakes();
      void loadModels();
    },
    reset: () => {
      yearSelect.value = "";
      refreshMakes();
      makeSelect.value = "";
      makeOther.hidden = true;
      makeOther.value = "";
      void loadModels();
    },
    fill: async (year, make, model) => {
      yearSelect.value = String(year);
      const listedMake = [...makeSelect.options].some((o) => o.value === make);
      makeSelect.value = listedMake ? make : OTHER;
      makeOther.hidden = listedMake;
      makeOther.value = listedMake ? "" : make;
      await loadModels();
      const match = closestModel(
        model,
        [...modelSelect.options]
          .map((option) => option.value)
          .filter((value) => value !== "" && value !== OTHER),
      );
      if (match !== undefined) {
        modelSelect.value = match;
        return;
      }
      if (!typingModel) {
        modelSelect.value = OTHER;
        modelOther.hidden = false;
      }
      modelOther.value = model;
    },
  };
}

/**
 * The model in NHTSA's list that a name means: the same name ("CR-V" = "CRV"), then one
 * that starts with it ("Silverado" → "Silverado 1500") or that it starts with
 * ("CT5-V Blackwing" → "CT5"), then for BMW-style "3 Series" the first "3xx" model.
 * Undefined when nothing is close.
 */
export function closestModel(
  name: string,
  models: readonly string[],
): string | undefined {
  const wanted = simplify(name);
  const series = /^(\d)\s*series$/i.exec(name.trim());
  return (
    models.find((model) => simplify(model) === wanted) ??
    models.find((model) => simplify(model).startsWith(wanted)) ??
    models
      .filter(
        (model) =>
          simplify(model).length >= 2 && wanted.startsWith(simplify(model)),
      )
      .sort((a, b) => b.length - a.length)[0] ??
    (series
      ? models.find((model) => new RegExp(`^${series[1]}\\d\\d`).test(model))
      : undefined)
  );
}

const simplify = simplifyName;

function setOptions(
  select: HTMLSelectElement,
  placeholder: string,
  values: string[],
  withOther = false,
): void {
  const options = [new Option(placeholder, "")];
  for (const value of values) options.push(new Option(value, value));
  if (withOther) options.push(new Option("Other…", OTHER));
  select.replaceChildren(...options);
}

function element<T extends HTMLElement>(selector: string): T {
  return document.querySelector<T>(selector)!;
}
