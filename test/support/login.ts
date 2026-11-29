import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type TestAgent from 'supertest/lib/agent.js';
import { testEnv } from './test-env.js';

/** Agent supertest yang sudah login (cookie sesi tersimpan). */
export async function login(
    app: INestApplication,
    email: string,
    password: string,
): Promise<TestAgent> {
    const agent = request.agent(app.getHttpServer());
    await agent
        .post('/api/auth/sign-in/email')
        .set('Origin', testEnv.BETTER_AUTH_URL)
        .send({ email, password })
        .expect(200);
    return agent;
}
