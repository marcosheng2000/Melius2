import { createContext, useContext, useState, useRef } from "react";

/**
 * TabStateContext – bewahrt Tab-Auswahl pro Seite über Navigation hinweg.
 * Jede Seite kann ihren Tab-Zustand hier speichern und wiederherstellen.
 *
 * Usage in a page:
 *   const { getTab, setTab } = useTabState();
 *   const [activeTab, setActiveTab] = useState(() => getTab("Characters") ?? "collection");
 *   // Beim Wechsel:
 *   setTab("Characters", newTab); setActiveTab(newTab);
 */
const TabStateContext = createContext(null);

export function TabStateProvider({ children }) {
  const tabsRef = useRef({});

  const getTab = (pageKey) => tabsRef.current[pageKey] ?? null;
  const setTab = (pageKey, tab) => { tabsRef.current[pageKey] = tab; };

  return (
    <TabStateContext.Provider value={{ getTab, setTab }}>
      {children}
    </TabStateContext.Provider>
  );
}

export function useTabState() {
  return useContext(TabStateContext);
}