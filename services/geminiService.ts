
import { GoogleGenAI, Type } from "@google/genai";
import { ImageAnalysis } from "../types";

const MODEL_NAME = 'gemini-3-flash-preview';

export const analyzeImage = async (base64Image: string): Promise<ImageAnalysis> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: [
      {
        parts: [
          {
            text: `Analyze this photograph like a world-class Director of Photography. Deconstruct the lighting and workflow.

            SPATIAL REASONING FOR LIGHTING MAP (MANDATORY ACCURACY):
            The goal is a Top-Down "Blueprint" of the set.
            - SUBJECT: Centered at (50, 50).
            - CAMERA: Static at (50, 90) - This is the "Front" of the set.
            - Y-AXIS (Depth): 0 is the far background (behind subject), 100 is the foreground (near camera).
            - X-AXIS (Width): 0 is the far left, 100 is the far right (relative to the camera's view).

            INSTRUCTION FOR POSITIONING LIGHTS BASED ON PHOTO CUES:
            1. HIGHLIGHTS & CATCHLIGHTS: The side of the face with highlights is where the light IS. 
            2. SHADOW DIRECTION: Shadows fall exactly 180 degrees away from the light.
               - IF shadow is cast downwards (towards bottom of photo): Light must be at the TOP of the map (Y < 40).
               - IF shadow is cast upwards (towards top of photo): Light must be at the BOTTOM of the map (Y > 60).
               - IF shadow is on the LEFT of the subject: Light must be on the RIGHT (X > 60).
               - IF shadow is on the RIGHT of the subject: Light must be on the LEFT (X < 40).

            EXAMPLES:
            - Light from Top-Right (Photo): Highlights on right, shadows cast down-left. Map Coord: (X: 85, Y: 15).
            - Light from Bottom-Right (Photo): Highlights on right, shadows cast up-left. Map Coord: (X: 85, Y: 85).
            - Classic 45-degree Key Light: (X: 20, Y: 70) or (X: 80, Y: 70).
            - Rim Light / Hair Light: Bright edge on head. Map Coord: (X: 50, Y: 10).

            Workflow Breakdown:
            1. Photography: Shooting details (lens, settings, framing).
            2. Capture One: RAW processing (exposure, color balance, skin tones).
            3. Photoshop: Final polish (retouching, grading, textures).
            4. Social Media: Marketing strategy (caption, tags, crops, and optimal posting time).
               - For 'bestTimeToPost', suggest a specific high-engagement window and reason (e.g. "Tuesday @ 10:00 AM - Professional studio work captures corporate audiences during peak morning scrolling.")

            Return JSON following the schema. Ensure 'lightingSetup' includes 'subject' at (50,50) and 'camera' at (50,90).`
          },
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          }
        ]
      }
    ],
    config: {
      stay_on_topic: true,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          photography: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              details: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["title", "description", "details"]
          },
          lightingSetup: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING, enum: ['subject', 'camera', 'light', 'softbox', 'bounce_white', 'bounce_black'] },
                x: { type: Type.NUMBER },
                y: { type: Type.NUMBER },
                label: { type: Type.STRING }
              },
              required: ["type", "x", "y", "label"]
            }
          },
          captureOne: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              details: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["title", "description", "details"]
          },
          photoshop: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              details: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["title", "description", "details"]
          },
          socialMedia: {
            type: Type.OBJECT,
            properties: {
              caption: { type: Type.STRING },
              hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
              cropAdvice: { type: Type.STRING },
              clientBlurb: { type: Type.STRING },
              bestTimeToPost: { type: Type.STRING }
            },
            required: ["caption", "hashtags", "cropAdvice", "clientBlurb", "bestTimeToPost"]
          }
        },
        required: ["photography", "lightingSetup", "captureOne", "photoshop", "socialMedia"]
      }
    }
  });

  if (!response.text) {
    throw new Error("No response from Gemini");
  }

  return JSON.parse(response.text) as ImageAnalysis;
};

export const refineStep = async (
  context: string, 
  question: string, 
  originalStepData: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `You are a professional photography mentor. 
  A user is asking a follow-up question about a specific workflow step.
  
  CONTEXT: ${context}
  ORIGINAL ADVICE: ${originalStepData}
  USER QUESTION: ${question}
  
  Provide a relaxed, clean, and helpful explanation. 
  Avoid dense technical jargon or long dissertations. 
  Instead, give a poppy little blurb that highlights the most important details or "the vibe" of how to achieve the look. 
  Be expert, but keep it brief and conversational in a stark, cool way.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
  });

  return response.text || "No further details could be generated.";
};
