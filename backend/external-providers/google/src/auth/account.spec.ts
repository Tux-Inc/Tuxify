import { of, throwError } from "rxjs";
import { OAuthClass } from "./classes/oauth.class";

describe("Google linked account", () => {
    const build = (get: () => any) => {
        const oauth = new OAuthClass({ id: "id", secret: "secret" }, "https://api.example.com", { get } as any);
        jest.spyOn((oauth as any).code, "getToken").mockResolvedValue({ token: { access_token: "at", refresh_token: "rt" } });
        return oauth;
    };

    it("stores the email of the linked account", async () => {
        const added = await build(() => of({ data: { email: "Jane@Gmail.com" } })).getToken("code", 7);
        expect(added).toEqual({ accessToken: "at", refreshToken: "rt", userId: 7, accountId: "jane@gmail.com" });
    });

    it("still links the account when the email cannot be read", async () => {
        const added = await build(() => throwError(() => new Error("403"))).getToken("code", 7);
        expect(added.accountId).toBeNull();
        expect(added.accessToken).toBe("at");
    });
});
