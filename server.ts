import express from 'express';
import { createServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import path from 'path';
import fs from 'fs';

async function createServerApp() {
    const app = express();
    app.use(express.json({ limit: '15mb' }));

    // Setup AI
    const apiKey = process.env.GEMINI_API_KEY;
    const ai = apiKey
        ? new GoogleGenAI({
              apiKey: apiKey,
              httpOptions: {
                  headers: {
                      'User-Agent': 'aistudio-build',
                  },
              },
          })
        : null;

    if (ai) {
        // Enrichment route
        app.post('/api/enrich', async (req: express.Request, res: express.Response) => {
            const { companyName } = req.body;
            if (!companyName) {
                return res.status(400).json({ error: 'companyName is required' });
            }
            try {
                const response = await ai.models.generateContent({
                    model: "gemini-2.5-flash",
                    contents: `Find phone, website, and address for the company: ${companyName}.`,
                    config: {
                        responseMimeType: "application/json",
                        responseSchema: {
                            type: Type.OBJECT,
                            properties: {
                                phone: { type: Type.STRING },
                                website: { type: Type.STRING },
                                address: { type: Type.STRING },
                            },
                            required: ["phone", "website", "address"],
                        }
                    },
                });
                res.json(JSON.parse(response.text!));
            } catch (err) {
                console.error(err);
                res.status(500).json({ error: 'Failed to enrich' });
            }
        });
    }

    // Outer Store Visual Search route: matches uploaded camera photo or Facebook post screenshot against store products
    app.post('/api/outer-store/visual-match', async (req: express.Request, res: express.Response) => {
        if (!ai) {
            return res.status(503).json({
                error: 'GEMINI_API_KEY_NOT_CONFIGURED',
                message: 'Visual AI matching is not configured on the server.',
            });
        }

        const { queryImageBase64, queryMimeType, candidates } = req.body || {};
        if (!queryImageBase64 || typeof queryImageBase64 !== 'string') {
            return res.status(400).json({ error: 'queryImageBase64 is required' });
        }
        if (!Array.isArray(candidates) || candidates.length === 0) {
            return res.status(400).json({ error: 'candidates array is required' });
        }

        try {
            const safeCandidates = candidates.slice(0, 40);
            const validIds = new Set<string>(
                safeCandidates.map((c: any) => String(c?.id || '')).filter(Boolean)
            );

            const parts: any[] = [
                {
                    text:
                        'IMAGE TO IDENTIFY (Customer uploaded photo or Facebook post screenshot). Ignore any Facebook UI bars, status bar, likes/comments buttons, or surrounding screen frame—focus on the product photo inside the post and any product clues/title in the screenshot:',
                },
                {
                    inlineData: {
                        mimeType: typeof queryMimeType === 'string' && queryMimeType.startsWith('image/')
                            ? queryMimeType
                            : 'image/jpeg',
                        data: queryImageBase64,
                    },
                },
                {
                    text: 'STORE CATALOG PRODUCTS TO COMPARE AGAINST:',
                },
            ];

            for (const cand of safeCandidates) {
                const candId = String(cand?.id || '').trim();
                const candName = String(cand?.name || '').trim();
                const candCategory = String(cand?.category || '').trim();
                if (!candId) continue;

                parts.push({
                    text: `Product ID: "${candId}" | Name: "${candName}" | Category: "${candCategory}"`,
                });

                if (typeof cand?.imageBase64 === 'string' && cand.imageBase64.length > 50) {
                    parts.push({
                        inlineData: {
                            mimeType: typeof cand?.mimeType === 'string' && cand.mimeType.startsWith('image/')
                                ? cand.mimeType
                                : 'image/jpeg',
                            data: cand.imageBase64,
                        },
                    });
                }
            }

            parts.push({
                text:
                    'Compare the product in the IMAGE TO IDENTIFY against all STORE CATALOG PRODUCTS above. ' +
                    'Return the matching Product IDs ordered by best match first (maximum 3). ' +
                    'Only include genuine visual or exact product matches. If no catalog product matches the image, return an empty matchedProductIds array and confidence "none".',
            });

            const response = await ai.models.generateContent({
                model: 'gemini-3.1-flash-lite',
                contents: { parts },
                config: {
                    thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            matchedProductIds: {
                                type: Type.ARRAY,
                                items: { type: Type.STRING },
                                description: 'IDs of matching catalog products, best match first (max 3). Empty if no match.',
                            },
                            confidence: {
                                type: Type.STRING,
                                description: 'Match confidence: high, medium, low, or none.',
                            },
                            reason: {
                                type: Type.STRING,
                                description: 'Brief 1-sentence reason describing what product was matched.',
                            },
                        },
                        required: ['matchedProductIds', 'confidence', 'reason'],
                    },
                },
            });

            const rawText = (response.text ?? '{}').trim();
            const parsed = JSON.parse(rawText);
            const rawIds: string[] = Array.isArray(parsed?.matchedProductIds)
                ? parsed.matchedProductIds.map((id: any) => String(id).trim())
                : [];
            const matchedProductIds = rawIds.filter((id) => validIds.has(id)).slice(0, 3);

            return res.json({
                matchedProductIds,
                confidence: String(parsed?.confidence || (matchedProductIds.length > 0 ? 'medium' : 'none')),
                reason: String(parsed?.reason || ''),
            });
        } catch (err: any) {
            console.error('Outer store visual match error:', err);
            const status = typeof err?.status === 'number' ? err.status : 500;
            return res.status(status >= 400 && status < 600 ? status : 500).json({
                error: 'VISUAL_MATCH_FAILED',
                message: err?.message || 'Failed to analyze image for product match.',
            });
        }
    });

    // Safe HTTPS image proxy for exact store product pixel matching
    app.get('/api/image-proxy', async (req: express.Request, res: express.Response) => {
        const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
        if (!rawUrl) {
            return res.status(400).json({ error: 'url is required' });
        }
        let parsed: URL;
        try {
            parsed = new URL(rawUrl);
        } catch {
            return res.status(400).json({ error: 'Invalid url' });
        }
        if (parsed.protocol !== 'https:') {
            return res.status(400).json({ error: 'Only https URLs are supported' });
        }
        const host = parsed.hostname.toLowerCase();
        if (
            host === 'localhost' ||
            host === '::1' ||
            host.startsWith('127.') ||
            host.startsWith('10.') ||
            host.startsWith('192.168.') ||
            host.startsWith('169.254.') ||
            /^172\.(1[6-9]|2\d|3[01])\./.test(host)
        ) {
            return res.status(403).json({ error: 'Disallowed host' });
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2000);
        try {
            const upstream = await fetch(parsed.toString(), { signal: controller.signal });
            if (!upstream.ok) {
                return res.status(502).json({ error: 'Upstream image fetch failed' });
            }
            const contentType = upstream.headers.get('content-type') || '';
            if (!contentType.startsWith('image/')) {
                return res.status(400).json({ error: 'URL did not return an image' });
            }
            const buf = Buffer.from(await upstream.arrayBuffer());
            res.setHeader('Content-Type', contentType);
            res.setHeader('Cache-Control', 'public, max-age=3600');
            return res.send(buf);
        } catch {
            return res.status(504).json({ error: 'Image proxy timeout' });
        } finally {
            clearTimeout(timer);
        }
    });

    const distPath = path.resolve(process.cwd(), 'dist');
    const isProduction = process.env.NODE_ENV === 'production';

    if (isProduction && fs.existsSync(distPath)) {
        app.use(express.static(distPath));
        app.get('*', (req: express.Request, res: express.Response) => {
            res.sendFile(path.resolve(distPath, 'index.html'));
        });
    } else {
        const isHmrDisabled = process.env.DISABLE_HMR === 'true';
        const vite = await createServer({
            server: {
                middlewareMode: true,
                hmr: isHmrDisabled ? false : undefined,
            },
            appType: 'spa',
        });
        app.use(vite.middlewares);

        // Fallback for SPA routing in dev mode
        app.get('*', async (req: express.Request, res: express.Response, next: express.NextFunction) => {
            if (req.originalUrl.startsWith('/api')) {
                return next();
            }
            try {
                const indexPath = path.resolve(process.cwd(), 'index.html');
                let template = fs.readFileSync(indexPath, 'utf-8');
                template = await vite.transformIndexHtml(req.originalUrl, template);
                res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
            } catch (e: any) {
                vite.ssrFixStacktrace(e);
                next(e);
            }
        });
    }

    function resolvePort(): number {
        const portArgIndex = process.argv.indexOf('--port');
        if (portArgIndex !== -1 && process.argv[portArgIndex + 1]) {
            const parsed = parseInt(process.argv[portArgIndex + 1], 10);
            if (!isNaN(parsed)) return parsed;
        }
        if (process.env.DEFAULT_APP_PORT) {
            const parsed = parseInt(process.env.DEFAULT_APP_PORT, 10);
            if (!isNaN(parsed)) return parsed;
        }
        if (process.env.PORT) {
            const parsed = parseInt(process.env.PORT, 10);
            if (parsed === 8080 && process.env.NODE_ENV !== 'production') {
                return 3000;
            }
            if (!isNaN(parsed)) return parsed;
        }
        return 3000;
    }

    const port = resolvePort();
    const server = app.listen(port, '0.0.0.0', () => {
        console.log(`Server running at http://0.0.0.0:${port}`);
    });

    server.on('error', (err: any) => {
        if (err.code === 'EADDRINUSE') {
            console.error(`Port ${port} is already in use.`);
        } else {
            console.error('Server error:', err);
        }
    });
}

createServerApp();
