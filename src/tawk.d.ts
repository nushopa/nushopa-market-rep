declare module "@tawk.to/tawk-messenger-react" {
  import type { ForwardRefExoticComponent, RefAttributes } from "react";

  export interface TawkHandle {
    setAttributes: (
      attributes: Record<string, string | undefined>,
      callback?: (error?: unknown) => void,
    ) => void;
    maximize: () => void;
    minimize: () => void;
    toggle: () => void;
    showWidget: () => void;
    hideWidget: () => void;
    addEvent: (
      event: string,
      metadata?: Record<string, unknown>,
      callback?: (error?: unknown) => void,
    ) => void;
  }

  export interface TawkMessengerProps {
    propertyId: string;
    widgetId: string;
    customStyle?: Record<string, unknown>;
    embedId?: string;
    basePath?: string;
    onLoad?: () => void;
    onStatusChange?: (status: string) => void;
    onBeforeLoad?: () => void;
    onChatMaximized?: () => void;
    onChatMinimized?: () => void;
    onChatHidden?: () => void;
    onChatStarted?: () => void;
    onChatEnded?: () => void;
    onPrechatSubmit?: (data: unknown) => void;
    onOfflineSubmit?: (data: unknown) => void;
    onChatMessageVisitor?: (message: unknown) => void;
    onChatMessageAgent?: (message: unknown) => void;
    onChatMessageSystem?: (message: unknown) => void;
    onAgentJoinChat?: (data: unknown) => void;
    onAgentLeaveChat?: (data: unknown) => void;
    onChatSatisfaction?: (satisfaction: unknown) => void;
    onVisitorNameChanged?: (name: string) => void;
    onFileUpload?: (link: string) => void;
    onTagsUpdated?: (data: unknown) => void;
    onUnreadCountChanged?: (count: number) => void;
  }

  const TawkMessengerReact: ForwardRefExoticComponent<
    TawkMessengerProps & RefAttributes<TawkHandle>
  >;

  export default TawkMessengerReact;
}
