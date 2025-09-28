// // 시연용 Mock 에셋 데이터

// export interface Asset {
//   id: number;
//   name: string;
//   creator: string;
//   creatorAddress: string;
//   price: number; // CTB
//   glbPath: string;
//   category: string;
//   imageUrl?: string;
//   createdAt: Date;
// }

// const mockAssets: Asset[] = [
//   {
//     id: 1,
//     name: "Baby Elephant",
//     creator: "WildlifeArt",
//     creatorAddress: "0x1234...5678",
//     price: 250,
//     glbPath: "/assets/BabyElephant.glb",
//     category: "ANIMALS",
//     createdAt: new Date("2025-01-15"),
//   },
//   {
//     id: 2,
//     name: "Desert Camel",
//     creator: "AnimalCraft",
//     creatorAddress: "0xabcd...efab",
//     price: 180,
//     glbPath: "/assets/camel.glb",
//     category: "ANIMALS",
//     createdAt: new Date("2025-01-14"),
//   },
//   {
//     id: 3,
//     name: "Wild Horse",
//     creator: "NatureStudio",
//     creatorAddress: "0x9999...1111",
//     price: 320,
//     glbPath: "/assets/horse.glb",
//     category: "ANIMALS",
//     createdAt: new Date("2025-01-13"),
//   },
//   {
//     id: 4,
//     name: "Speed Bike",
//     creator: "VehicleHub",
//     creatorAddress: "0x5555...6666",
//     price: 450,
//     glbPath: "/assets/bike.glb",
//     category: "VEHICLES",
//     createdAt: new Date("2025-01-12"),
//   },
//   {
//     id: 5,
//     name: "Cyber Cat",
//     creator: "PetLover",
//     creatorAddress: "0x7777...8888",
//     price: 220,
//     glbPath: "/assets/cat.glb",
//     category: "ANIMALS",
//     createdAt: new Date("2025-01-11"),
//   },
//   {
//     id: 6,
//     name: "Cosmic Dragon",
//     creator: "DragonMaster",
//     creatorAddress: "0x2222...3333",
//     price: 380,
//     glbPath: "/assets/dragon.glb",
//     category: "ANIMALS",
//     createdAt: new Date("2025-01-10"),
//   },
//   {
//     id: 7,
//     name: "Phoenix Bird",
//     creator: "BirdKeeper",
//     creatorAddress: "0x4444...5555",
//     price: 290,
//     glbPath: "/assets/phoenix.glb",
//     category: "ANIMALS",
//     createdAt: new Date("2025-01-09"),
//   },
//   {
//     id: 8,
//     name: "Quantum Rifle",
//     creator: "GunMaster",
//     creatorAddress: "0x1111...2222",
//     price: 340,
//     glbPath: "/assets/rifle.glb",
//     category: "WEAPONS",
//     createdAt: new Date("2025-01-08"),
//   },
//   {
//     id: 9,
//     name: "Magic Staff",
//     creator: "WizardCraft",
//     creatorAddress: "0x3333...4444",
//     price: 290,
//     glbPath: "/assets/staff.glb",
//     category: "WEAPONS",
//     createdAt: new Date("2025-01-07"),
//   },
//   {
//     id: 10,
//     name: "Neon Sword",
//     creator: "WeaponSmith",
//     creatorAddress: "0x5555...6666",
//     price: 380,
//     glbPath: "/assets/sword.glb",
//     category: "WEAPONS",
//     createdAt: new Date("2025-01-06"),
//   },
// ];

// // API 함수 (시연용)
// export const fetchAssets = async (
//   category?: string,
//   minPrice?: number,
//   maxPrice?: number
// ): Promise<Asset[]> => {
//   // 가짜 API 딜레이
//   await new Promise(resolve => setTimeout(resolve, 500));

//   let filtered = [...mockAssets];

//   // 카테고리 필터
//   if (category && category !== "ALL ASSETS") {
//     if (category === "NEW") {
//       filtered = filtered.filter(asset => {
//         const daysSinceCreated = Math.floor((Date.now() - asset.createdAt.getTime()) / (1000 * 60 * 60 * 24));
//         return daysSinceCreated <= 7;
//       });
//     } else if (category === "HOT") {
//       filtered = filtered.filter(asset => asset.price >= 300);
//     } else {
//       filtered = filtered.filter(asset => asset.category === category);
//     }
//   }

//   // 가격 필터
//   if (minPrice !== undefined) {
//     filtered = filtered.filter(asset => asset.price >= minPrice);
//   }

//   if (maxPrice !== undefined) {
//     filtered = filtered.filter(asset => asset.price <= maxPrice);
//   }

//   return filtered;
// };

// export const fetchAssetById = async (id: number): Promise<Asset | null> => {
//   await new Promise(resolve => setTimeout(resolve, 300));
//   return mockAssets.find(asset => asset.id === id) || null;
// };
