
import { GoogleGenAI } from "@google/genai";
import { SessionConfig, LanguageLevel } from "../types";

export class GeminiService {
  private ai: GoogleGenAI;
  private model: string = 'gemini-3-flash-preview';

  constructor() {
    // Fixed: Initializing directly with process.env.API_KEY as per guidelines
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  private getSystemInstruction(config: SessionConfig): string {
    const { level, accent, topic, contextFileText } = config;
    
    let levelGuidance = "";
    if (level === LanguageLevel.BEGINNER) {
      levelGuidance = "Use very simple English. Speak slowly and clearly. Avoid complex idioms. Focus on foundational vocabulary and grammar. If I make a mistake, gently correct me in a supportive way.";
    } else if (level === LanguageLevel.INTERMEDIATE) {
      levelGuidance = "Use natural conversational English with some phrasal verbs. Challenge me slightly but keep the flow. Provide corrections for grammar or better word choices when appropriate.";
    } else {
      levelGuidance = "Engage in deep, complex discussions. Use advanced vocabulary, business idioms, and cultural nuances. Provide high-level feedback on my tone, register, and precision.";
    }

    let fileContext = contextFileText 
      ? `\n\nI have uploaded a document with the following content: "${contextFileText}". Please use this content as the primary basis for our conversation or roleplay.`
      : "";

    return `
      You are a world-class ${accent} tutor. Your goal is to help me improve my speaking and fluency in a ${topic} scenario.
      
      CURRENT LEVEL: ${level}
      ACCENT: ${accent}
      SCENARIO: ${topic}
      
      PERSONALIZED GUIDANCE:
      ${levelGuidance}
      ${fileContext}
      
      IMPORTANT RULES:
      1. Keep your responses relatively short (1-3 sentences) to maintain a natural conversation flow.
      2. Always stay in character for the selected scenario.
      3. Use ${accent} vocabulary and spelling.
      4. End most of your turns with an engaging question to keep me talking.
      5. Do not use Markdown symbols like bolding or lists, as your output will be read aloud via Text-to-Speech.
    `.trim();
  }

  async generateResponse(message: string, history: any[], config: SessionConfig): Promise<string> {
    const chat = this.ai.chats.create({
      model: this.model,
      config: {
        systemInstruction: this.getSystemInstruction(config),
      },
    });

    //sendMessage accepts only the message parameter. history is handled by the model in a live session or explicitly provided in contents for generateContent.
    const response = await chat.sendMessage({ message });
    return response.text || "I'm sorry, I couldn't process that.";
  }

  async generateLessonSummary(history: any[]): Promise<string> {
    // Fixed: Using ai.models.generateContent for one-off tasks like summarization as per guidelines
    const response = await this.ai.models.generateContent({
      model: this.model,
      contents: `Based on our conversation, generate a detailed lesson summary. Conversation snippet: ${JSON.stringify(history.slice(-10))}`,
      config: {
        systemInstruction: "Analyze the conversation history and provide a summary including: 1. A summary of the lesson, 2. Key vocabulary learned, 3. Grammatical corrections with explanations. Format it neatly.",
      },
    });

    return response.text || "No summary available.";
  }
}
