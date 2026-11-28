"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "./supabase";

export type Study = {
  id: string;
  name: string;
  description: string;
  category: string;
  platform: string;
  file: string;
  href: string;
  color: string;
  version: string;
  storagePath?: string;
};
const categories = [
  "Price action",
  "Trend",
  "Volume",
  "Sessions",
  "Multi-tool",
];
const platforms = ["TradingView", "MetaTrader 5", "Other"];
export function validateSource(file: File) {
  if (!/\.(pine|txt|mq5|mq4|js|py)$/i.test(file.name))
    throw new Error("Choose a Pine, TXT, MQ5, MQ4, JS, or Python source file.");
  if (!file.size || file.size > 2 * 1024 * 1024)
    throw new Error("Choose a non-empty source file up to 2 MB.");
}
function localLibrary(initial: Study[]) {
  const data = JSON.parse(localStorage.getItem("tb-library") || "{}");
  const custom: Study[] = Array.isArray(data.custom)
    ? data.custom
        .filter(
          (s: Study) =>
            typeof s?.id === "string" &&
            /^custom-[A-Za-z0-9_-]+$/.test(s.id) &&
            typeof s.name === "string" &&
            typeof s.description === "string" &&
            typeof s.version === "string" &&
            categories.includes(s.category) &&
            platforms.includes(s.platform) &&
            typeof s.file === "string" &&
            s.file.startsWith("data:text/plain;charset=utf-8,"),
        )
        .map((s: Study) => ({
          ...s,
          href: "#",
          color: "purple",
          storagePath: undefined,
        }))
    : [];
  const ids = new Set([...initial, ...custom].map((s) => s.id));
  return {
    studies: [...initial, ...custom],
    favorites: Array.isArray(data.favorites)
      ? (data.favorites.filter(
          (id: unknown) => typeof id === "string" && ids.has(id),
        ) as string[])
      : ["dark", "trend"],
  };
}

export function useLibrary(initial: Study[]) {
  const [studies, setStudies] = useState<Study[]>(initial);
  const [favorites, setFavorites] = useState<string[]>(["dark", "trend"]);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const generation = useRef(0);
  const lock = useRef(false);
  const activeUser = useRef<string | null>(null);
  const load = useCallback(
    async (nextUser: User | null) => {
      const run = ++generation.current;
      activeUser.current = nextUser?.id || null;
      setUser(nextUser);
      setLoading(true);
      setAvailable(false);
      setError("");
      setMessage("");
      // Clear the previous account immediately. Never fall back to its data on errors.
      setStudies(initial);
      setFavorites([]);
      if (!nextUser) {
        try {
          const saved = localLibrary(initial);
          setStudies(saved.studies);
          setFavorites(saved.favorites);
        } catch {
          setError(
            "Could not read this browser’s local library. Your cloud account is unaffected.",
          );
        }
        setLoading(false);
        setAvailable(true);
        return;
      }
      try {
        const db = getSupabase()!;
        const [items, stars] = await Promise.all([
          db
            .from("tb_indicators")
            .select("*")
            .eq("owner_id", nextUser.id)
            .order("created_at", { ascending: false }),
          db
            .from("tb_favorites")
            .select("study_id")
            .eq("owner_id", nextUser.id),
        ]);
        if (items.error || stars.error)
          throw new Error(
            "Cloud library could not load. Check the connection and database migration, then retry.",
          );
        if (run !== generation.current) return;
        setStudies([
          ...initial,
          ...(items.data || []).map((row) => ({
            id: row.id,
            name: row.name,
            description: row.description,
            category: row.category,
            platform: row.platform,
            version: row.version,
            file: "",
            href: "#",
            color: "purple",
            storagePath: row.storage_path,
          })),
        ]);
        setFavorites((stars.data || []).map((row) => row.study_id));
        setAvailable(true);
      } catch (e) {
        if (run === generation.current)
          setError(
            e instanceof Error ? e.message : "Cloud library unavailable.",
          );
      } finally {
        if (run === generation.current) setLoading(false);
      }
    },
    [initial],
  );
  useEffect(() => {
    const db = getSupabase();
    if (!db) {
      void load(null);
      return;
    }
    // INITIAL_SESSION is emitted by the SDK, avoiding races with a parallel getSession call.
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((event, session) => {
      if (
        event === "INITIAL_SESSION" ||
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT"
      ) {
        queueMicrotask(() => {
          void load(session?.user || null);
        });
      }
    });
    return () => {
      subscription.unsubscribe();
      generation.current++;
    };
  }, [load]);
  useEffect(() => {
    if (loading || !available || user) return;
    try {
      localStorage.setItem(
        "tb-library",
        JSON.stringify({
          custom: studies.filter((s) => !initial.some((i) => i.id === s.id)),
          favorites,
        }),
      );
    } catch {
      setError(
        "Browser storage is unavailable or full. Local changes may not persist; keep your source files.",
      );
    }
  }, [loading, available, user, studies, favorites, initial]);

  async function perform(fn: () => Promise<void>) {
    if (lock.current || loading || !available) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Operation failed. Please retry.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function insertCloud(item: Study, file: File, ownerId: string) {
    validateSource(file);
    const db = getSupabase()!;
    const path = `${ownerId}/${item.id}/source.txt`;
    const upload = await db.storage
      .from("tb-indicators")
      .upload(path, new Blob([await file.text()], { type: "text/plain" }), {
        contentType: "text/plain",
        upsert: false,
      });
    if (upload.error)
      throw new Error(
        "Source upload failed. Check storage setup and try again.",
      );
    const saved = await db
      .from("tb_indicators")
      .insert({
        owner_id: ownerId,
        id: item.id,
        name: item.name.trim(),
        description: item.description,
        category: item.category,
        platform: item.platform,
        version: item.version,
        storage_path: path,
      });
    if (saved.error) {
      const cleanup = await db.storage.from("tb-indicators").remove([path]);
      throw new Error(
        cleanup.error
          ? "Metadata save failed; an orphaned private upload may remain. Contact the project administrator."
          : "Indicator could not be saved. The uploaded file was removed; please retry.",
      );
    }
    return { ...item, file: "", storagePath: path };
  }
  async function add(data: FormData) {
    let success = false;
    await perform(async () => {
      const file = data.get("file") as File;
      validateSource(file);
      const item: Study = {
        id: `custom-${crypto.randomUUID()}`,
        name: String(data.get("name") || "").trim(),
        description: String(
          data.get("description") || "Your custom research indicator.",
        ),
        category: String(data.get("category")),
        platform: String(data.get("platform")),
        file: "",
        href: "#",
        color: "purple",
        version: file.name.split(".").pop()!.toUpperCase(),
      };
      if (
        !item.name ||
        item.name.length > 70 ||
        item.description.length > 180 ||
        !categories.includes(item.category) ||
        !platforms.includes(item.platform)
      )
        throw new Error("Please check the indicator fields.");
      const ownerId = user?.id || null;
      const saved = ownerId
        ? await insertCloud(item, file, ownerId)
        : {
            ...item,
            file: `data:text/plain;charset=utf-8,${encodeURIComponent(await file.text())}`,
          };
      if (activeUser.current !== ownerId) return;
      setStudies((s) => [...s, saved]);
      setMessage(
        ownerId
          ? "Indicator saved to your private cloud library."
          : "Indicator saved in this browser only. Sign in for cloud storage.",
      );
      success = true;
    });
    return success;
  }
  async function toggle(id: string) {
    await perform(async () => {
      const ownerId = user?.id || null;
      const selected = favorites.includes(id);
      if (ownerId) {
        const db = getSupabase()!;
        const result = selected
          ? await db
              .from("tb_favorites")
              .delete()
              .eq("owner_id", ownerId)
              .eq("study_id", id)
          : await db
              .from("tb_favorites")
              .upsert(
                { owner_id: ownerId, study_id: id },
                { onConflict: "owner_id,study_id", ignoreDuplicates: true },
              );
        if (result.error)
          throw new Error("Favorite was not saved. Please retry.");
      }
      if (activeUser.current === ownerId)
        setFavorites((f) =>
          selected ? f.filter((i) => i !== id) : [...f, id],
        );
    });
  }
  async function download(study: Study) {
    await perform(async () => {
      const ownerId = user?.id;
      if (!ownerId || !study.storagePath) return;
      const result = await getSupabase()!
        .storage.from("tb-indicators")
        .download(study.storagePath);
      if (result.error)
        throw new Error(
          "Private download failed. Please sign in again or retry.",
        );
      if (activeUser.current !== ownerId) return;
      const url = URL.createObjectURL(result.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${study.name.replace(/[^a-z0-9_-]/gi, "_")}.${study.version.toLowerCase()}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }
  async function importLocal() {
    await perform(async () => {
      if (!user) return;
      const ownerId = user.id;
      const local = localLibrary(initial);
      const existing = new Set(studies.map((s) => s.id));
      let count = 0;
      for (const item of local.studies.filter(
        (s) => !initial.some((i) => i.id === s.id) && !existing.has(s.id),
      )) {
        if (activeUser.current !== ownerId) return;
        // Decode only our known local text format, never fetch arbitrary stored URLs.
        const text = decodeURIComponent(
          item.file.slice("data:text/plain;charset=utf-8,".length),
        );
        const file = new File([text], `source.${item.version.toLowerCase()}`, {
          type: "text/plain",
        });
        const saved = await insertCloud(item, file, ownerId);
        if (activeUser.current !== ownerId) return;
        setStudies((s) => [...s, saved]);
        count++;
      }
      const validIds = new Set([...studies, ...local.studies].map((s) => s.id));
      const ids = local.favorites.filter((id) => validIds.has(id));
      if (ids.length) {
        const result = await getSupabase()!
          .from("tb_favorites")
          .upsert(
            ids.map((study_id) => ({ owner_id: ownerId, study_id })),
            { onConflict: "owner_id,study_id", ignoreDuplicates: true },
          );
        if (result.error)
          throw new Error(
            "Files were imported, but favorites failed. Retry the import to finish.",
          );
        if (activeUser.current !== ownerId) return;
        setFavorites((f) => Array.from(new Set([...f, ...ids])));
      }
      setMessage(
        `${count} indicator(s) imported. Local favorites merged. Original browser data was kept.`,
      );
    });
  }
  return {
    studies,
    favorites,
    user,
    loading,
    busy,
    available,
    error,
    message,
    add,
    toggle,
    download,
    importLocal,
    retry: () => load(user),
  };
}
