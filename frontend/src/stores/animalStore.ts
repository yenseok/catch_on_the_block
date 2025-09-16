import { create } from "zustand";
import type { Animal } from "../types/animal";

interface AnimalStore {
  selectedAnimals: Animal[];
  addSelectedAnimal: (animal: Animal) => void;
  setTestAnimals: () => void;
  clearSelectedAnimals: () => void;
}

const testAnimals: Animal[] = [
  {
    id: 1,
    name: "아기코끼리",
    glbUrl: "/assets/BabyElephant.glb",
  },
  {
    id: 2,
    name: "낙타",
    glbUrl: "/assets/camel.glb",
  },
];

export const useAnimalStore = create<AnimalStore>((set, get) => ({
  selectedAnimals: [],

  addSelectedAnimal: (animal: Animal) => {
    const { selectedAnimals } = get();
    set({ selectedAnimals: [...selectedAnimals, animal] });
  },

  setTestAnimals: () => {
    set({ selectedAnimals: testAnimals });
  },

  clearSelectedAnimals: () => {
    set({ selectedAnimals: [] });
  },
}));
