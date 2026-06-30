import { GoogleGenAI, Type } from '@google/genai';
import XLSX from 'xlsx';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Lazily initialize Gemini client
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is missing. Please set it in Settings > Secrets.');
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

/**
 * Main API request dispatcher
 */
export async function handleApiRequest(req: any, res: any): Promise<void> {
  const url = new URL(req.url || '', `http://${req.headers.host || 'localhost'}`);
  const path = url.pathname;

  // Only handle POST requests for our endpoints
  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
    return;
  }

  // Parse body helper for both Connect (Vite) and Express
  let body: any = {};
  try {
    if (req.body) {
      body = req.body;
    } else {
      body = await parseJsonBody(req);
    }
  } catch (err: any) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Invalid JSON body: ' + err.message }));
    return;
  }

  try {
    const ai = getAiClient();

    if (path === '/api/chat') {
      const { model, contents, systemInstruction, temperature, useSearch } = body;
      
      const modelName = model || 'gemini-3.5-flash';
      const config: any = {
        temperature: temperature !== undefined ? Number(temperature) : 0.7,
      };

      if (systemInstruction) {
        config.systemInstruction = systemInstruction;
      }

      if (useSearch) {
        config.tools = [{ googleSearch: {} }];
      }

      // We support streaming by default
      const responseStream = await ai.models.generateContentStream({
        model: modelName,
        contents: contents,
        config: config,
      });

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      });

      for await (const chunk of responseStream) {
        const text = chunk.text || '';
        const groundingMetadata = chunk.candidates?.[0]?.groundingMetadata;
        
        const payload = {
          text,
          groundingMetadata,
        };
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }

      res.write('data: [DONE]\n\n');
      res.end();
      return;

    } else if (path === '/api/generate-image') {
      const { prompt, aspectRatio } = body;
      if (!prompt) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Prompt is required' }));
        return;
      }

      // Default model for image generation is gemini-2.5-flash-image
      const modelName = 'gemini-2.5-flash-image';
      
      const response = await ai.models.generateContent({
        model: modelName,
        contents: {
          parts: [{ text: prompt }]
        },
        config: {
          imageConfig: {
            aspectRatio: aspectRatio || '1:1',
          }
        }
      });

      let base64Image = '';
      const parts = response.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part.inlineData) {
          base64Image = part.inlineData.data;
          break;
        }
      }

      if (!base64Image) {
        throw new Error('No image was returned from the model.');
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ imageUrl: `data:image/png;base64,${base64Image}` }));
      return;

    } else if (path === '/api/notion-sync') {
      const { items, notionApiKey, notionDatabaseId } = body;
      if (!notionApiKey || !notionDatabaseId) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Notion API key and Database ID are required' }));
        return;
      }
      if (!items || !Array.isArray(items) || items.length === 0) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Items array is required' }));
        return;
      }

      const results = [];
      for (const item of items) {
        try {
          const notionResponse = await fetch('https://api.notion.com/v1/pages', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${notionApiKey}`,
              'Content-Type': 'application/json',
              'Notion-Version': '2022-06-28',
            },
            body: JSON.stringify({
              parent: { database_id: notionDatabaseId },
              properties: {
                '제목': {
                  title: [{ text: { content: item.title || '' } }]
                },
                '날짜': {
                  date: item.date ? { start: item.date } : null
                },
                '유형': {
                  select: { name: item.type === 'event' ? '일정' : '업무' }
                },
                ...(item.priority ? {
                  '우선순위': {
                    select: { name: item.priority === 'high' ? '높음' : item.priority === 'medium' ? '보통' : '낮음' }
                  }
                } : {}),
                ...(item.description ? {
                  '설명': {
                    rich_text: [{ text: { content: item.description } }]
                  }
                } : {})
              }
            })
          });

          const notionData = await notionResponse.json();
          results.push({
            id: item.id,
            success: notionResponse.ok,
            notionId: notionData.id,
            error: notionResponse.ok ? null : notionData.message || 'Unknown error'
          });
        } catch (err: any) {
          results.push({
            id: item.id,
            success: false,
            error: err.message
          });
        }
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, results }));
      return;

    } else if (path === '/api/parse-schedule-file') {
      const { fileData, fileName, mimeType, userRole } = body;
      if (!fileData || !mimeType) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'File data and mime type are required' }));
        return;
      }

      const isExcel = mimeType.includes('spreadsheet') || mimeType.includes('excel') || fileName?.endsWith('.xlsx') || fileName?.endsWith('.xls') || fileName?.endsWith('.csv');
      let fileText = '';

      if (isExcel) {
        const buffer = Buffer.from(fileData, 'base64');
        const workbook = XLSX.read(buffer, { type: 'buffer' });
        const rows: string[] = [];
        for (const sheetName of workbook.SheetNames) {
          const sheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1 });
          rows.push(`--- ${sheetName} ---`);
          for (const row of jsonData) {
            if (Array.isArray(row)) {
              const text = row.filter((cell: any) => cell != null).join(' | ');
              if (text.trim()) rows.push(text);
            }
          }
        }
        fileText = rows.join('\n');
      }

      const prompt = `You are a smart schedule extraction assistant.
The user's role is: "${userRole || 'Not specified'}"

Extract all schedule-related items from the document below.
For each item determine:
- type: "event" or "task"
- title: short clear title
- date: YYYY-MM-DD
- time: HH:MM (events only)
- description: brief description
- category: work category based on user role
- priority: "high", "medium", or "low"

Return ONLY valid JSON:
{
  "events": [{ "title": "...", "date": "YYYY-MM-DD", "time": "HH:MM", "description": "..." }],
  "tasks": [{ "title": "...", "date": "YYYY-MM-DD", "category": "...", "priority": "high|medium|low" }]
}
If none found, return empty arrays. No markdown, no explanation.`;

      let resultText = '';
      if (isExcel) {
        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: [
            { role: 'user', parts: [{ text: fileText }, { text: prompt }] }
          ],
          config: { temperature: 0.1 }
        });
        resultText = response.text || '';
      } else {
        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: [
            { role: 'user', parts: [
              { inlineData: { mimeType, data: fileData } },
              { text: prompt }
            ]}
          ],
          config: { temperature: 0.1 }
        });
        resultText = response.text || '';
      }

      let cleanedText = resultText.trim();
      if (cleanedText.startsWith('```')) {
        cleanedText = cleanedText.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
      }

      try {
        const parsed = JSON.parse(cleanedText);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          events: Array.isArray(parsed.events) ? parsed.events : [],
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : []
        }));
      } catch {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, events: [], tasks: [], raw: cleanedText }));
      }
      return;

    } else if (path === '/api/brainstorm') {
      const { topic, depth } = body;
      if (!topic) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Topic is required' }));
        return;
      }

      // Generate a structured mindmap/brainstorm in JSON
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: `Generate a detailed brainstorming mindmap tree for: "${topic}". Provide a comprehensive hierarchy of concepts, strategies, subtopics, and action items. Keep the depth up to ${depth || 3}.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'The core topic title' },
              description: { type: Type.STRING, description: 'Brief overview of the brainstorm' },
              children: {
                type: Type.ARRAY,
                description: 'Sub-topics or branches of the mind map',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    color: { type: Type.STRING, description: 'A suggested accent tailwind color class (indigo, purple, pink, emerald, cyan, amber, rose, violet)' },
                    children: {
                      type: Type.ARRAY,
                      description: 'Deeper sub-branches',
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          title: { type: Type.STRING },
                          description: { type: Type.STRING },
                          notes: { type: Type.STRING, description: 'Bullet list or key details' }
                        },
                        required: ['title']
                      }
                    }
                  },
                  required: ['title', 'color']
                }
              }
            },
            required: ['title', 'children']
          }
        }
      });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(response.text);
      return;

    } else {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not Found' }));
      return;
    }

  } catch (err: any) {
    console.error('API Error:', err);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err.message || 'Internal Server Error' }));
    return;
  }
}

/**
 * Helper to parse body from standard stream
 */
function parseJsonBody(req: any): Promise<any> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk: any) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      if (!body) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', (err: any) => {
      reject(err);
    });
  });
}
