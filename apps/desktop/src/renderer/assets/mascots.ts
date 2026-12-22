function resolveMascotAsset(filename: string): string {
  return `${import.meta.env.BASE_URL}mascot/${filename}`;
}

export const MASCOTS = {
  celebrate: resolveMascotAsset("mascot-celebrate.png"),
  determined: resolveMascotAsset("mascot-determined.png"),
  flame: resolveMascotAsset("mascot-flame.png"),
  freeze: resolveMascotAsset("mascot-freeze.png"),
  icon: resolveMascotAsset("mascot-icon.jpeg"),
  loading: resolveMascotAsset("mascot-loading.png"),
  sad: resolveMascotAsset("mascot-sad.png"),
} as const;
