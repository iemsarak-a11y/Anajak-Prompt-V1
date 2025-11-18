
export interface Prompt {
  id: string;
  title: string;
  text: string;
  image: string | null; // Base64 encoded image string
  createdAt: string;
}

export type NewPrompt = Omit<Prompt, 'id' | 'createdAt'>;
