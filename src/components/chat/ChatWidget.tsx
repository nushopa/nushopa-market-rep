import { useEffect, useRef, type ReactNode } from "react";
import TawkMessengerReact, {
  type TawkHandle,
} from "@tawk.to/tawk-messenger-react";
import { TawkContext, type TawkUser } from "./tawkContext";

interface TawkProviderProps {
  children: ReactNode;
  user?: TawkUser | null;
}

export function TawkProvider({ children, user }: TawkProviderProps) {
  const tawkRef = useRef<TawkHandle>(null);

  const sendUser = () => {
    if (user?.email) {
      tawkRef.current?.setAttributes(
        { name: user.name, email: user.email },
        () => {},
      );
    }
  };

  useEffect(() => {
    sendUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return (
    <TawkContext.Provider value={tawkRef}>
      {children}
      <TawkMessengerReact
        propertyId={import.meta.env.VITE_TAWK_PROPERTY_ID}
        widgetId={import.meta.env.VITE_TAWK_WIDGET_ID}
        ref={tawkRef}
        onLoad={sendUser}
      />
    </TawkContext.Provider>
  );
}
