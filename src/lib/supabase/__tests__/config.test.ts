import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/config";

describe("Supabase environment config", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("prefers ANON_KEY, then PUBLISHABLE_KEY, then PUBLISHABLE_DEFAULT_KEY", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY = "default-key";
    expect(getSupabaseEnv().anonKey).toBe("default-key");

    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "pub-key";
    expect(getSupabaseEnv().anonKey).toBe("pub-key");

    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
    expect(getSupabaseEnv().anonKey).toBe("anon-key");
  });

  it("returns false when env vars are missing or contain template placeholders", () => {
    expect(isSupabaseConfigured()).toBe(false);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://your-project-id.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "valid-key";
    expect(isSupabaseConfigured()).toBe(false);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://real-project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "your-supabase-anon-key";
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("returns true when valid URL and key are present", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://real-project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_valid123";
    expect(isSupabaseConfigured()).toBe(true);
  });
});
