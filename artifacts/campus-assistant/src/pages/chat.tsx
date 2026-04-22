import { useState, useEffect, useRef } from "react";
import { useSendChatMessage, useGetChatHistory, getGetChatHistoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Bot, User, Loader2, MessageSquare } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export default function Chat() {
  const [sessionId, setSessionId] = useState<string>("");
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { student } = useAuth();
  
  useEffect(() => {
    // Generate session ID on mount
    setSessionId(crypto.randomUUID());
  }, []);

  const { data: history = [], isLoading: historyLoading } = useGetChatHistory(sessionId, {
    query: { enabled: !!sessionId, queryKey: getGetChatHistoryQueryKey(sessionId) }
  });

  const sendChat = useSendChatMessage();

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || !sessionId || sendChat.isPending) return;

    const message = input.trim();
    setInput("");

    // Optimistically update the UI if needed, but for simplicity relying on invalidation
    // The server doesn't return the newly created user message in the response
    // Actually we will invalidate on success.

    sendChat.mutate({ data: { message, sessionId, studentId: student?.studentId ?? null } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetChatHistoryQueryKey(sessionId) });
      }
    });
  };

  const quickQuestions = [
    "What are my classes tomorrow?",
    "What tasks are overdue?",
    "Which clubs can I join in Engineering?",
    "What events are coming up?",
    "Contact the IT department",
    "Where is the library?",
  ];

  const handleQuickQuestion = (q: string) => {
    setInput(q);
    if (!sessionId || sendChat.isPending) return;
    sendChat.mutate({ data: { message: q, sessionId, studentId: student?.studentId ?? null } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetChatHistoryQueryKey(sessionId) });
      }
    });
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, sendChat.isPending]);

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] max-h-[800px] animate-in fade-in zoom-in-95 duration-300">
      <div className="mb-4">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Campus Assistant</h1>
        <p className="text-muted-foreground">Ask me anything about campus life, resources, or events.</p>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden shadow-sm border-border">
        <CardHeader className="py-4 border-b bg-card">
          <CardTitle className="text-base flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
              <Bot className="h-4 w-4 text-primary-foreground" />
            </div>
            AI Assistant
          </CardTitle>
        </CardHeader>
        
        <CardContent className="flex-1 overflow-hidden p-0">
          <ScrollArea className="h-full p-4" ref={scrollRef}>
            <div className="space-y-4">
              {history.length === 0 && !historyLoading && (
                <div className="text-center py-10">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary mb-4">
                    <MessageSquare className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-medium text-foreground mb-2">How can I help you today?</h3>
                  <p className="text-muted-foreground max-w-sm mx-auto mb-6">
                    I can answer questions about events, departments, campus facilities, and more.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 max-w-md mx-auto">
                    {quickQuestions.map((q, i) => (
                      <Button 
                        key={i} 
                        variant="outline" 
                        size="sm" 
                        className="rounded-full bg-background"
                        onClick={() => handleQuickQuestion(q)}
                        disabled={sendChat.isPending}
                        data-testid={`btn-quick-q-${i}`}
                      >
                        {q}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {history.map((msg) => (
                <div 
                  key={msg.id} 
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex gap-3 max-w-[80%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${msg.role === 'user' ? 'bg-secondary text-secondary-foreground' : 'bg-primary text-primary-foreground'}`}>
                      {msg.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                    </div>
                    <div 
                      className={`rounded-2xl px-4 py-2 text-sm shadow-sm ${
                        msg.role === 'user' 
                          ? 'bg-primary text-primary-foreground rounded-tr-sm' 
                          : 'bg-muted border text-foreground rounded-tl-sm'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                </div>
              ))}
              
              {sendChat.isPending && (
                <div className="flex justify-start">
                  <div className="flex gap-3 max-w-[80%]">
                    <div className="flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center bg-primary text-primary-foreground">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="rounded-2xl rounded-tl-sm px-4 py-3 bg-muted border flex items-center gap-1 shadow-sm">
                      <div className="h-2 w-2 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="h-2 w-2 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="h-2 w-2 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>

        <CardFooter className="p-4 border-t bg-card">
          <form onSubmit={handleSend} className="flex w-full items-center gap-2">
            <Input 
              placeholder="Type your message..." 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sendChat.isPending || !sessionId}
              className="flex-1 bg-background"
              data-testid="input-chat"
            />
            <Button 
              type="submit" 
              size="icon" 
              disabled={!input.trim() || sendChat.isPending || !sessionId}
              className="flex-shrink-0 bg-secondary text-secondary-foreground hover:bg-secondary/90"
              data-testid="btn-send-chat"
            >
              {sendChat.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}

