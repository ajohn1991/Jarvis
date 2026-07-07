import { PageHeader } from "@/components/layout/sidebar";
import { ChatInterface } from "@/components/chat/chat-interface";

export default function ChatPage() {
  return (
    <>
      <PageHeader
        title="AI Assistant"
        description="Ask Jarvis anything about your business using live data"
      />
      <ChatInterface />
    </>
  );
}
