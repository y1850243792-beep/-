import { GoogleGenAI } from "@google/genai";
import { AnalysisResult } from "../types";

// In a real app, this should be handled securely. For this demo, we assume env var is available.
const apiKey = process.env.API_KEY || ''; 

const ai = new GoogleGenAI({ apiKey });

export const analyzeAudio = async (
  audioBase64: string, 
  exerciseName: string
): Promise<AnalysisResult> => {
  if (!apiKey) {
    throw new Error("API Key is missing. Please configure process.env.API_KEY.");
  }

  const modelId = "gemini-2.5-flash"; // Optimized for speed and multimodal inputs
  
  const prompt = `
    你是一位专业的流行音乐声乐教练。
    学生刚刚完成了一个"${exerciseName}"的练习。
    请分析这段音频（音频包含学生的练习声音）。
    
    请从以下几个维度进行评分和点评：
    1. 音准 (Pitch Accuracy)
    2. 气息支撑 (Breath Support)
    3. 音色质量 (Tone Quality)

    请严格以 JSON 格式返回结果，不要包含 Markdown 格式标记。
    JSON 结构如下：
    {
      "score": number, // 0-100 总分
      "feedback": "简短的总评 (中文)",
      "strengths": ["优点1", "优点2"], // 最多2点
      "improvements": ["改进建议1", "改进建议2", "改进建议3"] // 具体可执行的建议，最多3点
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
             inlineData: {
               mimeType: "audio/webm; codecs=opus", // Assuming MediaRecorder output defaults
               data: audioBase64
             }
          },
          {
            text: prompt
          }
        ]
      },
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text || "{}";
    // Clean potential markdown blocks just in case
    const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    try {
      const result: AnalysisResult = JSON.parse(cleanText);
      return result;
    } catch (parseError) {
      console.error("Failed to parse Gemini JSON:", text);
      return {
        score: 0,
        feedback: "AI 解析结果失败，请重试。",
        strengths: [],
        improvements: ["请检查网络或重新录制"]
      };
    }

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
