"use client";
import { createContext, useContext, useEffect, useState } from "react";
import type { Course } from "@/lib/types";
type Basket = {
  items: Course[];
  ready: boolean;
  add: (c: Course) => void;
  remove: (id: string) => void;
  clear: () => void;
};
const Context = createContext<Basket>({
  items: [],
  ready: false,
  add: () => {},
  remove: () => {},
  clear: () => {},
});
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Course[]>([]),
    [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem("devschool-cart-v1") || "[]");
      if (Array.isArray(data))
        setItems(
          data
            .filter(
              (c) =>
                c &&
                typeof c.id === "string" &&
                typeof c.title === "string" &&
                typeof c.price_cents === "number",
            )
            .slice(0, 20),
        );
    } catch {
    } finally {
      setReady(true);
    }
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem("devschool-cart-v1", JSON.stringify(items));
      } catch {}
  }, [items, ready]);
  function add(c: Course) {
    setItems((old) => (old.some((x) => x.id === c.id) || old.length >= 20 ? old : [...old, c]));
  }
  return (
    <Context.Provider
      value={{
        items,
        ready,
        add,
        remove: (id) => setItems((old) => old.filter((c) => c.id !== id)),
        clear: () => setItems([]),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useCart = () => useContext(Context);
