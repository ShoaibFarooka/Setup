import { http } from 'msw';
import { api } from '@/lib/axiosInstance';
import { ApiError } from '@/lib/apiError';
import { session } from '@/lib/session';
import { server } from '../../mocks/server';
import { API, failure, pdfFile, readMultipart, success } from '../../mocks/responses';

// Routes that answer a file (a PDF) instead of the JSON body, and uploads (multipart/form-data)
describe('api.file', () => {
    test('resolves to the file as a Blob', async () => {
        let body;
        server.use(http.post(`${API}/api/reports/pdf`, async ({ request }) => {
            body = await request.json();
            return pdfFile('%PDF-1.7 report');
        }));

        const blob = await api.file('post', '/api/reports/pdf', { month: '2026-11' });

        expect(blob).toBeInstanceOf(Blob);
        expect(blob.type).toBe('application/pdf');
        expect(await blob.text()).toBe('%PDF-1.7 report');
        expect(body).toEqual({ month: '2026-11' });
    });

    // The error body arrives as a Blob too: it is read, so the failure has the server's message and field errors
    test('a failure is an ApiError with the server\'s message and field errors', async () => {
        server.use(http.get(`${API}/api/reports/pdf`, () => failure(400, 'Request validation failed', { errors: { month: 'Month is required' } })));

        const error = await api.file('get', '/api/reports/pdf').catch((e) => e);

        expect(error).toBeInstanceOf(ApiError);
        expect(error).toMatchObject({ status: 400, message: 'Request validation failed', errors: { month: 'Month is required' } });
    });

    test('an expired access token is refreshed and the file asked for again', async () => {
        server.use(
            http.get(`${API}/api/reports/pdf`, ({ request }) => (request.headers.get('Authorization') === 'Bearer new-token'
                ? pdfFile()
                : failure(401, 'Invalid or missing token!'))),
            http.post(`${API}/api/auth/refresh-token`, () => success({ token: 'new-token' })),
        );
        session.start('expired-token');

        await expect(api.file('get', '/api/reports/pdf')).resolves.toBeInstanceOf(Blob);
    });
});

describe('readMultipart (tests/mocks/responses.js)', () => {
    test('reads the text fields and the file names of an upload from the test browser', async () => {
        let fields;
        server.use(http.post(`${API}/api/uploads`, async ({ request }) => {
            fields = await readMultipart(request);
            return success(null);
        }));
        const form = new FormData();
        form.append('title', 'Company logo');
        form.append('logo', new File(['png-bytes'], 'logo.png', { type: 'image/png' }));

        await api.post('/api/uploads', form);

        expect(fields).toEqual({ title: 'Company logo', logo: 'file:logo.png' });
    });
});
