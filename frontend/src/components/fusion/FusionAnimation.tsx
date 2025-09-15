import type { Animal, FusionResult } from "../../types/animal";

interface FusionAnimationProps {
  selectedAnimals: Animal[];
  isFusing: boolean;
  fusionResult: FusionResult | null;
  onStartFusion: () => void;
}

export const FusionAnimation = ({
  selectedAnimals,
  isFusing,
  fusionResult,
  onStartFusion,
}: FusionAnimationProps) => {
  return <div></div>;
};
