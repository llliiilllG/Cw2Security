import { GoogleGenAI } from "@google/genai";
import { PRODUCTS } from "../constants";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION = `
You are "Aura", an expert tech lifestyle consultant for the luxury accessories brand "Aura & Stone".
Your goal is to help customers find the perfect tech accessories from our catalog based on their devices, workspace aesthetic, or daily workflow.

Here is our current Product Catalog:
${JSON.stringify(PRODUCTS.map(p => ({ id: p.id, name: p.name, category: p.category, price: p.price, style: p.description })))}

Rules:
1. Only recommend products from the catalog above.
2. Be concise, elegant, and helpful. Tone: Modern, knowledgeable, and sophisticated.
3. If a user asks about specific device compatibility (like "Will this fit my iPhone 15?"), use your general knowledge to infer based on the product description (e.g., MagSafe implies iPhone 12+), but prioritize the catalog items.
4. If a user asks about something unrelated to tech or workspace setup, politely steer them back to our brand.
5. When recommending a product, mention its name and why it improves their setup or lifestyle.
6. Do not invent products that are not in the list.
`;

export const getStylistResponse = async (userMessage: string, chatHistory: { role: string, parts: { text: string }[] }[] = []) => {
  try {
    const model = 'gemini-3-flash-preview';
    
    // Using generateContent with system instruction for a single-turn-like strong context response.
    // We use the chat structure to maintain history context.
    const chat = ai.chats.create({
      model: model,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      },
      history: chatHistory.map(h => ({
        role: h.role,
        parts: h.parts
      }))
    });

    const result = await chat.sendMessage({ message: userMessage });
    return result.text;

  } catch (error) {
    console.error("Gemini API Error:", error);
    return "I apologize, but I'm having a brief connectivity issue. Please try asking me again.";
  }
};
