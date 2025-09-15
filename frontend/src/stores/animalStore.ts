import { create } from "zustand";
import type { Animal } from "../types/animal";

interface AnimalStore {
  selectedAnimals: Animal[];
  addSelectedAnimal: (animal: Animal) => void;
}

export const useAnimalStore = create<AnimalStore>((set, get) => ({
  selectedAnimals: [],

  addSelectedAnimal: (animal: Animal) => {
    const { selectedAnimals } = get();

    set({ selectedAnimals: [...selectedAnimals, animal] });
  },
}));
