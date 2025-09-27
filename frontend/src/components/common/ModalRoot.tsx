// src/components/common/ModalRoot.tsx
import { useFusionStore } from "../../stores/fusionStore";
import FusionResultModal from "../fusion/FusionResultModal";

export default function ModalRoot() {
  const { resultModalOpen } = useFusionStore();

  if (!resultModalOpen) return null;

  return <FusionResultModal />;
}
