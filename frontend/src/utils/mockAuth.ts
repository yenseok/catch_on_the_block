// // 임시 Mock 인증 시스템 (시연용)

// interface User {
//   id: string;
//   username: string;
//   email: string;
//   walletAddress: string;
//   password: string;
// }

// const USERS_KEY = 'mock_users';
// const AUTH_KEY = 'mock_auth_token';

// // LocalStorage에서 사용자 목록 가져오기
// const getUsers = (): User[] => {
//   const users = localStorage.getItem(USERS_KEY);
//   return users ? JSON.parse(users) : [];
// };

// // LocalStorage에 사용자 저장
// const saveUsers = (users: User[]) => {
//   localStorage.setItem(USERS_KEY, JSON.stringify(users));
// };

// // 회원가입
// export const mockSignup = async (data: {
//   username: string;
//   email: string;
//   password: string;
//   walletAddress: string;
// }): Promise<{ success: boolean; message: string }> => {
//   // 가짜 API 딜레이
//   await new Promise(resolve => setTimeout(resolve, 1000));

//   const users = getUsers();

//   // 중복 체크
//   if (users.find(u => u.email === data.email)) {
//     return { success: false, message: 'Email already exists' };
//   }

//   if (users.find(u => u.walletAddress === data.walletAddress)) {
//     return { success: false, message: 'Wallet already registered' };
//   }

//   // 새 사용자 추가
//   const newUser: User = {
//     id: Date.now().toString(),
//     ...data
//   };

//   users.push(newUser);
//   saveUsers(users);

//   return { success: true, message: 'Signup successful' };
// };

// // 로그인 (일반)
// export const mockLogin = async (data: {
//   username: string;
//   password: string;
// }): Promise<{ success: boolean; message: string; token?: string; user?: User }> => {
//   await new Promise(resolve => setTimeout(resolve, 1000));

//   const users = getUsers();
//   const user = users.find(
//     u => u.username === data.username && u.password === data.password
//   );

//   if (!user) {
//     return { success: false, message: 'Invalid credentials' };
//   }

//   // 가짜 토큰 생성
//   const token = btoa(JSON.stringify({ userId: user.id, timestamp: Date.now() }));
//   localStorage.setItem(AUTH_KEY, token);

//   return {
//     success: true,
//     message: 'Login successful',
//     token,
//     user: { ...user, password: '' } // 비밀번호 제외
//   };
// };

// // 메타마스크 로그인
// export const mockMetaMaskLogin = async (walletAddress: string): Promise<{
//   success: boolean;
//   message: string;
//   token?: string;
//   user?: User;
// }> => {
//   await new Promise(resolve => setTimeout(resolve, 1000));

//   const users = getUsers();
//   const user = users.find(u => u.walletAddress === walletAddress);

//   if (!user) {
//     return { success: false, message: 'Wallet not registered. Please sign up first.' };
//   }

//   const token = btoa(JSON.stringify({ userId: user.id, timestamp: Date.now() }));
//   localStorage.setItem(AUTH_KEY, token);

//   return {
//     success: true,
//     message: 'Login successful',
//     token,
//     user: { ...user, password: '' }
//   };
// };

// // 로그아웃
// export const mockLogout = () => {
//   localStorage.removeItem(AUTH_KEY);
// };

// // 현재 로그인 사용자 확인
// export const getCurrentUser = (): User | null => {
//   const token = localStorage.getItem(AUTH_KEY);
//   if (!token) return null;

//   try {
//     const { userId } = JSON.parse(atob(token));
//     const users = getUsers();
//     const user = users.find(u => u.id === userId);
//     return user ? { ...user, password: '' } : null;
//   } catch {
//     return null;
//   }
// };

// // 로그인 여부 확인
// export const isAuthenticated = (): boolean => {
//   return !!localStorage.getItem(AUTH_KEY);
// };
