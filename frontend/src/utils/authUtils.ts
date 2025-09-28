import { authApi } from "../api/authApi";

export const checkAuthAndNavigate = async (
  navigate: (path: string) => void,
  targetPath: string,
  showAlert: boolean = true
): Promise<boolean> => {
  try {
    const user = await authApi.getCurrentUser();
    if (user) {
      navigate(targetPath);
      return true;
    } else {
      if (showAlert) {
        alert("로그인이 필요한 서비스입니다.");
      }
      navigate("/login");
      return false;
    }
  } catch (error) {
    if (showAlert) {
      alert("로그인이 필요한 서비스입니다.");
    }
    navigate("/login");
    return false;
  }
};

export const checkAuthForAction = async (
  navigate: (path: string) => void,
  action: () => void,
  showAlert: boolean = true
): Promise<boolean> => {
  try {
    const user = await authApi.getCurrentUser();
    if (user) {
      action();
      return true;
    } else {
      if (showAlert) {
        alert("로그인이 필요한 서비스입니다.");
      }
      navigate("/login");
      return false;
    }
  } catch (error) {
    if (showAlert) {
      alert("로그인이 필요한 서비스입니다.");
    }
    navigate("/login");
    return false;
  }
};