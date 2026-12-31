import { describe, expect, it } from "vitest";
import { createMemoryAuth, signInWithCookies } from "@/lib/auth/test-auth";
import { isOpenTestRegistration } from "@/lib/pilot-registration";

describe("temporary open synthetic-pilot registration", () => {
  it("is opt-in and defaults to secure registration", () => {
    expect(isOpenTestRegistration({})).toBe(false);
    expect(isOpenTestRegistration({ EVOLUSG_OPEN_TEST_REGISTRATION: "false" })).toBe(false);
    expect(isOpenTestRegistration({ EVOLUSG_OPEN_TEST_REGISTRATION: "true" })).toBe(true);
  });

  it("allows a non-allowlisted account to register and sign in without email confirmation", async () => {
    const { auth, inbox, store } = createMemoryAuth({ openTestRegistration: true, allowedEmails: "" });
    const password = "test-password-123";
    const email = "outside@example.test";
    const created = await auth.api.signUpEmail({ body: { name: "Conta Fictícia", email, password } });
    expect(created.user.email).toBe(email);
    expect(created.user.emailVerified).toBe(false);
    expect(store.session).toHaveLength(0);
    expect(inbox).toHaveLength(0);
    const signedIn = await signInWithCookies(auth, email, password);
    expect(signedIn.body.user?.email).toBe(email);
    expect(signedIn.body.token).toBeTruthy();
    expect(inbox).toHaveLength(0);
    await expect(auth.api.signInEmail({ body: {email, password:"other-password-123"} })).rejects.toThrow();
  });

  it("does not let duplicate signup replace the password of an existing account", async () => {
    const { auth, store } = createMemoryAuth({ openTestRegistration: true });
    const email = "same@example.test";
    const password = "original-password-123";
    await auth.api.signUpEmail({ body:{name:"Original",email,password} });
    try {
      await auth.api.signUpEmail({ body:{name:"Duplicate",email,password:"different-password-123"} });
    } catch { /* rejection or generic success are safe */ }
    expect(store.user).toHaveLength(1);
    await expect(auth.api.signInEmail({body:{email,password:"different-password-123"}})).rejects.toThrow();
    expect((await auth.api.signInEmail({body:{email,password}})).user.name).toBe("Original");
  });
});
