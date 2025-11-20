import React, { createContext, useContext, useState, useEffect } from "react";

// 1. Create the context
const ThemeContext = createContext();

// 2. Create the provider component
export function ThemeProvider({ children }) {
  // Default to 'light' or check local storage
  const [theme, setTheme] = useState(
    () => localStorage.getItem("theme") || "light"
  );

  // 3. Update <body> and localStorage when theme changes
  useEffect(() => {
    // Add/remove the data-theme attribute on the body
    document.body.setAttribute("data-theme", theme);
    // Save the user's preference
    localStorage.setItem("theme", theme);
  }, [theme]);

  // 4. The toggle function
  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === "light" ? "dark" : "light"));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// 5. Create a custom hook for easy access
export const useTheme = () => useContext(ThemeContext);
