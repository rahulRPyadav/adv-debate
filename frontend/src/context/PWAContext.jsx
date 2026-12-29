import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

const PWAContext = createContext(null);

const isStandalone = () => {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    navigator.standalone === true
  );
};

export function PWAProvider({ children }) {
  const promptRef = useRef(null);

  const [canInstall, setCanInstall] = useState(false);
  const [installed, setInstalled] = useState(isStandalone);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    const handlePrompt = (event) => {
      event.preventDefault();

      promptRef.current = event;
      setCanInstall(true);
    };

    const handleInstalled = () => {
      promptRef.current = null;

      setCanInstall(false);
      setInstalled(true);
    };

    window.addEventListener(
      "beforeinstallprompt",
      handlePrompt
    );

    window.addEventListener(
      "appinstalled",
      handleInstalled
    );

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handlePrompt
      );

      window.removeEventListener(
        "appinstalled",
        handleInstalled
      );
    };
  }, []);

  const installApp = async () => {
    const prompt = promptRef.current;

    if (!prompt) return "unavailable";

    promptRef.current = null;
    setCanInstall(false);
    setInstalling(true);

    try {
      await prompt.prompt();

      const choice = await prompt.userChoice;

      return choice.outcome;
    } catch {
      return "failed";
    } finally {
      setInstalling(false);
    }
  };

  return (
    <PWAContext.Provider
      value={{
        canInstall,
        installed,
        installing,
        installApp,
      }}
    >
      {children}
    </PWAContext.Provider>
  );
}

export function usePWA() {
  const context = useContext(PWAContext);

  if (!context) {
    throw new Error(
      "usePWA must be used inside PWAProvider"
    );
  }

  return context;
}