// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

// Security checks of the gateway HTTP surface (RAPPORT step 2a).
// The app is configured exactly like main.ts; NATS is replaced by a fake client
// that records every message the gateway would send.
process.env.NODE_ENV = "production"; // no Devtools HTTP server during the tests
process.env.GMAIL_PUSH_TOKEN = "gmail-push-token";
process.env.PROVIDER_STATE_SECRET = "provider-state-secret";
process.env.NATS_REQUEST_TIMEOUT_MS = "300";

import request from "supertest";
import { NEVER, Observable, of, throwError } from "rxjs";
import { Test } from "@nestjs/testing";
import { RpcException } from "@nestjs/microservices";
import {
    FLOW_EVENTS_PUBLISHER,
    currentRequestId,
    signExpiringUserState,
    verifyExpiringUserState,
} from "@tuxify/common";
import { NestExpressApplication } from "@nestjs/platform-express";
import { configureApp } from "../src/app.setup.js";
import { GatewayModule } from "../src/gateway.module.js";

const USER_ID = 42;
const TOKEN = "valid-token";
const FLOW_ID = "0b7f5c2e-4f6e-4c8a-9a39-2f1d7f1d2a10";

type Message = { pattern: string; data: any };

class FakeNatsClient {
    sent: Message[] = [];
    emitted: Message[] = [];
    /** request id in effect when each message was sent (put in a NATS header) */
    requestIds: (string | undefined)[] = [];
    /** health.<service> answers: "down", or "silent" for no answer at all */
    health: Record<string, "down" | "silent"> = {};
    /** patterns that never answer */
    silent = new Set<string>();
    /** patterns without any service listening */
    stopped = new Set<string>();

    send(pattern: string, data: any): Observable<any> {
        this.requestIds.push(currentRequestId());
        if (pattern === "auth.jwt.verify") {
            return data === TOKEN
                ? of(USER_ID)
                : throwError(() => new RpcException("Invalid token"));
        }
        if (pattern.startsWith("health.")) {
            const state = this.health[pattern.slice(7)];
            return state === "silent"
                ? NEVER
                : of({ status: state === "down" ? "down" : "up" });
        }
        this.sent.push({ pattern, data });
        if (this.silent.has(pattern)) return NEVER;
        if (this.stopped.has(pattern)) {
            return throwError(
                () =>
                    new Error(
                        `Empty response. There are no subscribers listening to that message ("${pattern}")`,
                    ),
            );
        }
        if (pattern === "providers.github.remove") {
            return throwError(
                () => new RpcException("No github account linked"),
            );
        }
        return of(
            pattern === "providers.google.add.callback"
                ? "https://tuxify.tux-inc.com/app/services"
                : { ok: true },
        );
    }

    emit(pattern: string, data: any): Observable<any> {
        this.emitted.push({ pattern, data });
        return of(undefined);
    }

    connect = async () => undefined;
    close = async () => undefined;
}

const step = (
    name: string,
    type: "action" | "reaction",
    inputs: { name: string; title?: string; value?: string }[] = type ===
    "reaction"
        ? [{ name: "to", title: "To", value: "a@b.c" }]
        : [],
) => ({
    uuid: "s1",
    type,
    name,
    title: "Step",
    service: { name: "google", image: "https://example.com/g.svg" },
    inputs,
    outputs: [{ name: "id", title: "Id" }],
});

describe("Gateway security (e2e)", () => {
    let app: NestExpressApplication;
    let nats: FakeNatsClient;
    const triggers: unknown[] = [];
    const auth = { Authorization: `Bearer ${TOKEN}` };

    beforeAll(async () => {
        nats = new FakeNatsClient();
        const moduleRef = await Test.createTestingModule({
            imports: [GatewayModule],
        })
            .overrideProvider("NATS_CLIENT")
            .useValue(nats)
            .overrideProvider(FLOW_EVENTS_PUBLISHER)
            .useValue({
                publishTrigger: async (trigger: unknown) => {
                    triggers.push(trigger);
                },
            })
            .compile();
        app = moduleRef.createNestApplication<NestExpressApplication>();
        configureApp(app);
        await app.init();
    });

    afterAll(async () => {
        await app.close();
    });

    beforeEach(() => {
        nats.sent = [];
        nats.emitted = [];
        triggers.length = 0;
        nats.requestIds = [];
        nats.health = {};
        nats.silent.clear();
        nats.stopped.clear();
    });

    describe("correlation id", () => {
        it("keeps a valid X-Request-Id and sends it with the NATS messages", async () => {
            const res = await request(app.getHttpServer())
                .get("/flows")
                .set("Authorization", `Bearer ${TOKEN}`)
                .set("X-Request-Id", "trace-123")
                .expect(200);
            expect(res.headers["x-request-id"]).toBe("trace-123");
            // the guard (auth.jwt.verify) and the handler (flows.get)
            expect(nats.requestIds).toEqual(["trace-123", "trace-123"]);
        });

        it("creates an id when the client sends none or an invalid one", async () => {
            for (const header of [undefined, "<script> not valid"]) {
                const req = request(app.getHttpServer())
                    .get("/flows")
                    .set("Authorization", `Bearer ${TOKEN}`);
                const res = await (
                    header ? req.set("X-Request-Id", header) : req
                ).expect(200);
                expect(res.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
            }
            const [a, b, c, d] = nats.requestIds;
            expect(a).toBe(b);
            expect(c).toBe(d);
            expect(a).not.toBe(c);
        });
    });

    describe("OpenAPI", () => {
        it("serves the document generated from the shared schemas", async () => {
            const res = await request(app.getHttpServer())
                .get("/openapi.json")
                .expect(200);
            expect(res.body.openapi).toBe("3.1.0");
            expect(Object.keys(res.body.paths)).toContain("/flows/{id}");
            // the step name rule lives in the schema, not in a hand-written DTO
            expect(
                res.body.components.schemas.FlowBody.properties.data.items
                    .properties.name.maxLength,
            ).toBe(200);
            expect(nats.sent).toHaveLength(0);
        });
    });

    describe("flows", () => {
        it("requires a valid bearer token", async () => {
            await request(app.getHttpServer()).get("/flows").expect(401);
            await request(app.getHttpServer())
                .get("/flows")
                .set("Authorization", "Bearer forged")
                .expect(403);
            expect(nats.sent).toHaveLength(0);
        });

        it("rejects a step whose name is an internal NATS subject", async () => {
            for (const name of [
                "auth.jwt.verify",
                "providers.google.getTokens",
                "provider.google.action.>",
            ]) {
                await request(app.getHttpServer())
                    .post("/flows")
                    .set(auth)
                    .send({ name: "evil", data: [step(name, "reaction")] })
                    .expect(400);
            }
            expect(nats.sent).toHaveLength(0);
        });

        it("rejects a step whose type does not match its name", async () => {
            await request(app.getHttpServer())
                .post("/flows")
                .set(auth)
                .send({
                    name: "f",
                    data: [
                        step("provider.google.reaction.gmail.send", "action"),
                    ],
                })
                .expect(400);
        });

        it("checks the inputs of the steps against the provider manifests", async () => {
            const send = (inputs: { name: string; value?: string }[]) =>
                step("provider.google.reaction.gmail.send", "reaction", inputs);
            // an input the reaction does not declare
            const unknown = await request(app.getHttpServer())
                .post("/flows")
                .set(auth)
                .send({
                    name: "f",
                    data: [send([{ name: "bcc", value: "x" }])],
                })
                .expect(400);
            expect(unknown.body.message).toEqual([
                "data.0.inputs: provider.google.reaction.gmail.send has no input named bcc",
            ]);
            // a draft may miss values, an enabled flow may not
            await request(app.getHttpServer())
                .post("/flows")
                .set(auth)
                .send({ name: "draft", data: [send([{ name: "to" }])] })
                .expect(201);
            const enabled = await request(app.getHttpServer())
                .post("/flows")
                .set(auth)
                .send({
                    name: "on",
                    enabled: true,
                    data: [send([{ name: "to", value: "a@b.c" }])],
                })
                .expect(400);
            expect(enabled.body.message).toContain(
                "data.0.inputs: provider.google.reaction.gmail.send: the input subject is required",
            );
        });

        it("creates a flow for the authenticated user only, without client-set fields", async () => {
            await request(app.getHttpServer())
                .post("/flows")
                .set(auth)
                .send({
                    name: "My flow",
                    userId: 1,
                    _id: "forced-id",
                    lastRun: "2020-01-01",
                    data: [
                        step("provider.google.action.gmail.receive", "action"),
                        step("provider.google.reaction.gmail.send", "reaction"),
                    ],
                })
                .expect(201);
            expect(nats.sent).toHaveLength(1);
            const { pattern, data } = nats.sent[0];
            expect(pattern).toBe("flow.create");
            expect(data.userId).toBe(USER_ID);
            expect(data._id).toBeUndefined();
            expect(data.lastRun).toBeUndefined();
            expect(data.data[0].service).toEqual({
                name: "google",
                image: "https://example.com/g.svg",
            });
            expect(data.data[1].inputs[0]).toEqual({
                name: "to",
                title: "To",
                value: "a@b.c",
            });
        });

        it("updates a flow with the id from the URL and the authenticated user", async () => {
            await request(app.getHttpServer())
                .put(`/flows/${FLOW_ID}`)
                .set(auth)
                .send({
                    name: "Renamed",
                    _id: "other",
                    userId: 1,
                    enabled: true,
                })
                .expect(200);
            expect(nats.sent[0]).toEqual({
                pattern: "flow.update",
                data: {
                    name: "Renamed",
                    enabled: true,
                    _id: FLOW_ID,
                    userId: USER_ID,
                },
            });
        });

        it("rejects flow ids that are not UUIDs", async () => {
            await request(app.getHttpServer())
                .get("/flows/not-a-uuid")
                .set(auth)
                .expect(400);
            await request(app.getHttpServer())
                .delete("/flows/1;drop")
                .set(auth)
                .expect(400);
            expect(nats.sent).toHaveLength(0);
        });

        it("only triggers provider actions manually", async () => {
            await request(app.getHttpServer())
                .post("/flows/actions/providers.google.getTokens")
                .set(auth)
                .send({})
                .expect(400);
            await request(app.getHttpServer())
                .post("/flows/actions/provider.google.action.gmail.receive")
                .set(auth)
                .send({ subject: "hi" })
                .expect(202, { queued: true });
            // stored in JetStream (FLOW_EVENTS), not sent over core NATS
            expect(triggers).toEqual([
                {
                    userId: USER_ID,
                    actionName: "provider.google.action.gmail.receive",
                    data: { subject: "hi" },
                },
            ]);
            expect(nats.sent).toHaveLength(0);
        });
    });

    describe("providers", () => {
        it("only accepts registered providers in subjects", async () => {
            for (const provider of ["evil", "google.add", "*", "%3E"]) {
                await request(app.getHttpServer())
                    .get(`/providers/${provider}/add`)
                    .set(auth)
                    .expect(404);
            }
            expect(nats.sent).toHaveLength(0);
        });
    });

    describe("provider unlinking", () => {
        it("removes the link of the authenticated user only", async () => {
            await request(app.getHttpServer())
                .delete("/providers/google")
                .set(auth)
                .expect(200);
            expect(nats.sent).toEqual([
                {
                    pattern: "providers.google.remove",
                    data: { provider: "google", userId: USER_ID },
                },
            ]);
        });

        it("answers 404 when no account is linked", async () => {
            await request(app.getHttpServer())
                .delete("/providers/github")
                .set(auth)
                .expect(404);
        });

        it("requires authentication and a registered provider", async () => {
            await request(app.getHttpServer())
                .delete("/providers/google")
                .expect(401);
            await request(app.getHttpServer())
                .delete("/providers/evil")
                .set(auth)
                .expect(404);
            expect(nats.sent).toHaveLength(0);
        });
    });

    describe("provider linking (OAuth state)", () => {
        const SECRET = "provider-state-secret";
        const linkCookieOf = (res: request.Response): string | undefined =>
            (
                [res.headers["set-cookie"]].flat().filter(Boolean) as string[]
            ).find((c) => c.startsWith("tuxify_link_state="));

        /** Starts a linking as USER_ID and returns the state sent to the provider and the cookie. */
        async function startLinking(provider = "google") {
            const res = await request(app.getHttpServer())
                .get(`/providers/${provider}/add`)
                .set(auth)
                .expect(200);
            const message = nats.sent.find(
                (m) => m.pattern === `providers.${provider}.add`,
            );
            const setCookie = linkCookieOf(res);
            return {
                state: message?.data.state as string,
                setCookie,
                cookie: setCookie?.split(";")[0],
                message,
            };
        }

        const callback = (
            state: string,
            cookie?: string,
            provider = "google",
        ) => {
            const req = request(app.getHttpServer()).get(
                `/providers/${provider}/callback?code=abc&state=${encodeURIComponent(state)}`,
            );
            return cookie ? req.set("Cookie", cookie) : req;
        };

        it("creates a signed state for the authenticated user and sets it as an httpOnly cookie", async () => {
            const { state, setCookie, message } = await startLinking();
            expect(message?.data).toEqual({
                provider: "google",
                userId: USER_ID,
                state,
            });
            expect(verifyExpiringUserState(state, SECRET)).toBe(USER_ID);
            expect(setCookie).toMatch(/HttpOnly/i);
            expect(setCookie).toMatch(/SameSite=Lax/i);
            expect(setCookie).toMatch(/Path=\/providers\/google\/callback/);
        });

        it("links the account of the user who started it, taken from the verified state", async () => {
            const { state, cookie } = await startLinking();
            nats.sent = [];
            await callback(state, cookie)
                .expect(302)
                .expect("Location", "https://tuxify.tux-inc.com/app/services");
            expect(nats.sent).toEqual([
                {
                    pattern: "providers.google.add.callback",
                    data: {
                        provider: "google",
                        code: "abc",
                        state,
                        userId: USER_ID,
                    },
                },
            ]);
        });

        it("rejects a callback opened in another browser (no cookie)", async () => {
            const { state } = await startLinking();
            nats.sent = [];
            await callback(state).expect(403);
            expect(nats.sent).toHaveLength(0);
        });

        it("rejects a linking link started by someone else", async () => {
            // the attacker starts a linking for their own account and sends the URL to a victim
            const attackerState = signExpiringUserState(666, SECRET, 600);
            const { cookie: victimCookie } = await startLinking();
            nats.sent = [];
            await callback(attackerState, victimCookie).expect(403);
            expect(nats.sent).toHaveLength(0);
        });

        it("rejects forged, tampered or expired states even with a matching cookie", async () => {
            const forged = "deadbeef-42";
            const [, exp, nonce, signature] = signExpiringUserState(
                USER_ID,
                SECRET,
                600,
            ).split(".");
            const tampered = `666.${exp}.${nonce}.${signature}`;
            const expired = signExpiringUserState(
                USER_ID,
                SECRET,
                600,
                Date.now() - 3600_000,
            );
            const otherSecret = signExpiringUserState(USER_ID, "other", 600);
            for (const state of [forged, tampered, expired, otherSecret]) {
                await callback(
                    state,
                    `tuxify_link_state=${encodeURIComponent(state)}`,
                ).expect(403);
            }
            expect(nats.sent).toHaveLength(0);
        });

        it("refuses to start a linking when PROVIDER_STATE_SECRET is not set", async () => {
            delete process.env.PROVIDER_STATE_SECRET;
            try {
                await request(app.getHttpServer())
                    .get("/providers/google/add")
                    .set(auth)
                    .expect(503);
                expect(nats.sent).toHaveLength(0);
            } finally {
                process.env.PROVIDER_STATE_SECRET = SECRET;
            }
        });

        it("lets the frontend send credentials (cookie) to the API", async () => {
            const res = await request(app.getHttpServer())
                .get("/providers/infos")
                .set("Origin", "http://localhost:8080");
            expect(res.headers["access-control-allow-credentials"]).toBe(
                "true",
            );
        });
    });

    describe("webhooks", () => {
        it("rejects unknown webhooks", async () => {
            for (const path of [
                "github/action/issue.create",
                "google/action/gmail.>",
                "microsoft/action/outlook.x",
                "evil/action/x",
            ]) {
                await request(app.getHttpServer())
                    .post(`/providers/${path}`)
                    .send({})
                    .expect(404);
            }
            expect(nats.emitted).toHaveLength(0);
        });

        it("authenticates Gmail push notifications with GMAIL_PUSH_TOKEN", async () => {
            await request(app.getHttpServer())
                .post("/providers/google/action/gmail.receive")
                .send({})
                .expect(401);
            await request(app.getHttpServer())
                .post("/providers/google/action/gmail.receive?token=wrong")
                .send({})
                .expect(401);
            expect(nats.emitted).toHaveLength(0);
            await request(app.getHttpServer())
                .post(
                    "/providers/google/action/gmail.receive?token=gmail-push-token",
                )
                .send({ message: { data: "e30=" } })
                .expect(202);
            expect(nats.emitted).toEqual([
                {
                    pattern: "provider.google.action.gmail.receive",
                    data: { message: { data: "e30=" } },
                },
            ]);
        });

        it("answers the Microsoft Graph validation handshake without forwarding it", async () => {
            const res = await request(app.getHttpServer())
                .post(
                    "/providers/microsoft/action/outlook?validationToken=Validation%3A%20abc",
                )
                .expect(200);
            expect(res.text).toBe("Validation: abc");
            expect(res.headers["content-type"]).toMatch(/^text\/plain/);
            expect(nats.emitted).toHaveLength(0);
        });

        it("forwards Microsoft notifications for the Microsoft service to verify", async () => {
            await request(app.getHttpServer())
                .post("/providers/microsoft/action/todo")
                .send({ value: [{ clientState: "x" }] })
                .expect(202);
            expect(nats.emitted).toEqual([
                {
                    pattern: "provider.microsoft.action.todo",
                    data: { value: [{ clientState: "x" }] },
                },
            ]);
        });
    });

    describe("health and timeouts", () => {
        it("GET /health is 200 when every service answers up", async () => {
            const res = await request(app.getHttpServer())
                .get("/health")
                .expect(200);
            expect(res.body.status).toBe("up");
            expect(Object.keys(res.body.services).sort()).toEqual([
                "auth",
                "flows",
                "gateway",
                "github",
                "google",
                "mailer",
                "microsoft",
                "providers",
            ]);
        });

        it("GET /health is 503 with the details when a service is down or silent", async () => {
            nats.health = { flows: "down", mailer: "silent" };
            const started = Date.now();
            const res = await request(app.getHttpServer())
                .get("/health")
                .expect(503);
            expect(res.body.status).toBe("down");
            expect(res.body.services.flows.status).toBe("down");
            expect(res.body.services.mailer.status).toBe("down");
            expect(res.body.services.auth.status).toBe("up");
            expect(Date.now() - started).toBeLessThan(4000); // services are asked in parallel
        });

        it("answers 503 when no service listens (service stopped)", async () => {
            nats.stopped.add("flows.get");
            await request(app.getHttpServer())
                .get("/flows")
                .set(auth)
                .expect(503);
        });

        it("answers 504 instead of hanging when a service does not answer", async () => {
            nats.silent.add("flows.get");
            await request(app.getHttpServer())
                .get("/flows")
                .set(auth)
                .expect(504);
        });
    });

    describe("HTTP hardening", () => {
        it("sets security headers", async () => {
            const res = await request(app.getHttpServer())
                .get("/providers/infos")
                .expect(200);
            expect(res.headers["x-content-type-options"]).toBe("nosniff");
            expect(res.headers["x-powered-by"]).toBeUndefined();
        });

        it("only allows the configured CORS origins", async () => {
            const allowed = await request(app.getHttpServer())
                .get("/providers/infos")
                .set("Origin", "http://localhost:8080");
            expect(allowed.headers["access-control-allow-origin"]).toBe(
                "http://localhost:8080",
            );
            const denied = await request(app.getHttpServer())
                .get("/providers/infos")
                .set("Origin", "https://evil.example");
            expect(
                denied.headers["access-control-allow-origin"],
            ).toBeUndefined();
        });
    });
});
