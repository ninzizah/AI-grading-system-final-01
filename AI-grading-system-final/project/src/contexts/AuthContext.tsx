import React, { createContext, useContext, useState, useEffect } from 'react';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'student' | 'lecturer' | 'admin';
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string, role: 'student' | 'lecturer') => Promise<boolean>;
  logout: () => void;
  getAllUsers: () => User[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Mock users for demo purposes
const mockUsers = [
  { id: '1', email: 'lecturer@edu.com', password: 'lecturer123', name: 'Dr. Sarah Wilson', role: 'lecturer' as const },
  { id: '2', email: 'student@edu.com', password: 'student123', name: 'John Doe', role: 'student' as const },
  { id: '3', email: 'Admin', password: '1212', name: 'System Administrator', role: 'admin' as const }
];

// Store users in localStorage to persist across sessions
const getUsersFromStorage = () => {
  const stored = localStorage.getItem('allUsers');
  if (stored) {
    return JSON.parse(stored);
  }
  // Initialize with default users
  localStorage.setItem('allUsers', JSON.stringify(mockUsers));
  return mockUsers;
};

const saveUsersToStorage = (users: any[]) => {
  localStorage.setItem('allUsers', JSON.stringify(users));
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [allUsers, setAllUsers] = useState(getUsersFromStorage());

  useEffect(() => {
    // Check if user is stored in localStorage
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    const currentUsers = getUsersFromStorage();
    const foundUser = currentUsers.find((u: any) => u.email === email && u.password === password);
    
    if (foundUser) {
      const userData = { 
        id: foundUser.id, 
        email: foundUser.email, 
        name: foundUser.name, 
        role: foundUser.role 
      };
      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));
      return true;
    }
    
    return false;
  };

  const register = async (name: string, email: string, password: string, role: 'student' | 'lecturer'): Promise<boolean> => {
    const currentUsers = getUsersFromStorage();
    
    // Check if email already exists
    const existingUser = currentUsers.find((u: any) => u.email === email);
    if (existingUser) {
      return false;
    }
    
    // Create new user
    const newUser = {
      id: (currentUsers.length + 1).toString(),
      email,
      password,
      name,
      role
    };
    
    const updatedUsers = [...currentUsers, newUser];
    saveUsersToStorage(updatedUsers);
    setAllUsers(updatedUsers);
    
    return true;
  };

  const getAllUsers = () => {
    return getUsersFromStorage();
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    getAllUsers
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}