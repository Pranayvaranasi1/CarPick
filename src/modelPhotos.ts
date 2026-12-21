/** Pictures shipped with CarPick for specific models, in public/cars/. */
const MODEL_PHOTOS: Record<string, string> = {
  "tesla|cybertruck": "cars/cybertruck.webp",
};

/** The address of CarPick's own picture of this model, if it has one. */
export function modelPhotoUrl(make: string, model: string): string | undefined {
  const photo =
    MODEL_PHOTOS[`${make.trim().toLowerCase()}|${model.trim().toLowerCase()}`];
  // BASE_URL keeps the path right both locally and in the GitHub Pages subfolder.
  return photo === undefined
    ? undefined
    : `${import.meta.env.BASE_URL}${photo}`;
}
