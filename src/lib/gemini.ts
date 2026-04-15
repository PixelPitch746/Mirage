import { GoogleGenAI, Modality, Type, GenerateContentResponse } from "@google/genai";

const getAI = () => {
  // The selected API key is available using process.env.API_KEY or process.env.GEMINI_API_KEY
  const apiKey = (process.env as any).API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set. Please select an API key.");
  }
  return new GoogleGenAI({ apiKey });
};

export async function generateInteriorDesign(
  base64Image: string,
  mimeType: string,
  style: string,
  colorScheme: string,
  roomType: string
) {
  const ai = getAI();
  const prompt = `Reimagine this space as a ${roomType} in a ${style} style with a ${colorScheme} color scheme. Maintain the basic layout and structure of the room but completely transform the furniture, decor, and overall aesthetic to match a ${roomType} functionality. Return a high-quality image of the redesigned space.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Image,
            mimeType: mimeType,
          },
        },
        {
          text: prompt,
        },
      ],
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1",
      },
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image generated");
}

export async function getChatResponse(
  messages: { role: "user" | "model"; text: string }[],
  context: {
    style: string;
    budget: string;
    stores: string[];
    colorScheme: string;
    roomType: string;
  }
) {
  const ai = getAI();
  
  const history = messages.map(m => ({
    role: m.role,
    parts: [{ text: m.text }]
  }));

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: history,
    config: {
      systemInstruction: `You are an expert AI Interior Design Consultant. 
      The user is working with a ${context.style} style, a budget of ${context.budget}, and prefers stores like ${context.stores.join(", ")}. 
      Their chosen color scheme is ${context.colorScheme} and the room type is ${context.roomType}.
      Your goal is to help them refine their design.
      
      CRITICAL:
      1. If the user asks for a change that requires a new image generation (e.g., "make the rug blue", "change to a bedroom", "use a scandinavian style"), you MUST call the 'redesign' function.
      2. If the user asks for product recommendations, shoppable links, or items for their space, you MUST call the 'get_new_products' function to update the product list in the UI.
      
      Only update the parameters that the user explicitly asked to change.
      When suggesting products, try to match their budget and preferred stores.
      Provide specific product recommendations with descriptions and prices if possible.
      Keep your advice practical, stylish, and encouraging.`,
      tools: [{
        functionDeclarations: [
          {
            name: "redesign",
            description: "Triggers a new image generation with updated design parameters.",
            parameters: {
              type: Type.OBJECT,
              properties: {
                style: { type: Type.STRING, description: "The new design style." },
                colorScheme: { type: Type.STRING, description: "The new color scheme." },
                roomType: { type: Type.STRING, description: "The new room type." },
                budget: { type: Type.STRING, description: "The new budget range." },
              }
            }
          },
          {
            name: "get_new_products",
            description: "Fetches a fresh list of product recommendations based on current or updated design parameters.",
            parameters: {
              type: Type.OBJECT,
              properties: {
                style: { type: Type.STRING },
                budget: { type: Type.STRING },
                colorScheme: { type: Type.STRING },
              }
            }
          }
        ]
      }]
    }
  });

  const call = response.functionCalls?.[0];

  if (call) {
    return {
      type: 'function_call',
      name: call.name,
      args: call.args
    };
  }

  return {
    type: 'text',
    text: response.text
  };
}

export async function generateSpeech(text: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Say naturally: ${text}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: "Kore" },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (base64Audio) {
    return `data:audio/wav;base64,${base64Audio}`;
  }
  return null;
}

export async function getProductRecommendations(
  style: string,
  budget: string,
  stores: string[],
  colorScheme: string
) {
  const ai = getAI();
  const randomSeed = Math.floor(Math.random() * 1000000);
  const prompt = `Based on a ${style} interior design style, a budget of ${budget}, and preferred stores like ${stores.join(", ")}, 
  recommend 5-7 key furniture or decor items that would fit a ${colorScheme} color scheme. 
  
  CRITICAL: Be extremely creative and diverse in your recommendations. Avoid generic choices. 
  Randomness Seed: ${randomSeed}
  
  For each item, provide:
  - Item Name
  - Estimated Price
  - Store Name
  - Why it fits the design
  - A direct URL to the product on the store's website (if you are confident, otherwise provide a direct search URL on that store's site)
  Return the response as a JSON array of objects.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            price: { type: Type.STRING },
            store: { type: Type.STRING },
            reason: { type: Type.STRING },
            link: { type: Type.STRING },
          },
          required: ["name", "price", "store", "reason", "link"],
        },
      },
    },
  });

  return JSON.parse(response.text);
}
