"use client";

import { ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ReminderExplainer, {
  REMINDER_EXPLAINER_TITLE,
} from "@/components/ReminderExplainer";
import SaveAsApp from "@/components/SaveAsApp";
import Button from "@/components/ui/Button";
import Eyebrow from "@/components/ui/Eyebrow";
import Field from "@/components/ui/Field";
import Headline from "@/components/ui/Headline";
import Sheet from "@/components/ui/Sheet";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import pkg from "../../../../package.json";
import { getMissionDef } from "@/content/missions";
import { ConflictError, ValidationError } from "@/lib/data/types";
import { PRODUCT } from "@/content/product";
import UsageSetting from "@/components/usage/UsageSetting";
import { track } from "@/lib/analytics";
import { store, useAppData } from "@/lib/data/store";
import {
  DEV_TOOLS,
  isDemo,
  LEGAL_PRIVACY_URL,
  LEGAL_TERMS_URL,
  SUPPORT_EMAIL,
} from "@/lib/env";
import {
  getPermission,
  hasActiveSubscription,
  subscribeToPush,
  unsubscribeFromPush,
  usePushSupport,
} from "@/lib/push";
import { cn, tomorrowLocal } from "@/lib/utils";

/** "0.5.0-beta" → "Beta 0.5"; "1.2.0" → "v1.2.0". */
function formatVersion(v: string): string {
  const m = v.match(/^(\d+)\.(\d+)\.\d+-beta/);
  return m ? `Beta ${m[1]}.${m[2]}` : `v${v}`;
}

function Group({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6">
      <Eyebrow>{title}</Eyebrow>
      <div className="glass mt-3 space-y-4 rounded-[20px] p-5">{children}</div>
    </section>
  );
}

function LinkRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-12 w-full items-center justify-between gap-3 text-left"
    >
      <span className="text-[17px] text-ink-0">{label}</span>
      <ChevronRight aria-hidden size={20} className="text-ink-2" />
    </button>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const { profile, missions, error, refresh } = useAppData();
  const [name, setName] = useState("");
  const [identity, setIdentity] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pushOn, setPushOn] = useState(false);
  const [explainerOpen, setExplainerOpen] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const support = usePushSupport();
  // Seed the editable fields once; a background revalidate must not clobber typing.
  const seeded = useRef(false);

  useEffect(() => {
    if (!error) return;
    showToast("Couldn't load your settings.", { retry: () => void refresh() });
  }, [error, refresh, showToast]);

  useEffect(() => {
    void hasActiveSubscription().then(setPushOn);
  }, []);

  useEffect(() => {
    if (!profile || seeded.current) return;
    seeded.current = true;
    setName(profile.display_name ?? "");
    setIdentity(profile.identity_statement ?? "");
  }, [profile]);

  if (!profile) {
    return (
      <main className="flex flex-1 items-center justify-center text-ink-2">
        <Spinner />
      </main>
    );
  }

  async function saveName() {
    if (!profile) return;
    const trimmed = name.trim();
    if (trimmed === (profile.display_name ?? "")) return;
    try {
      await store.updateProfile({ display_name: trimmed || null });
    } catch {
      showToast("Couldn't save your name. Please try again.", {
        retry: () => void saveName(),
      });
    }
  }

  async function saveIdentity() {
    if (!profile) return;
    const trimmed = identity.trim();
    if (trimmed === (profile.identity_statement ?? "")) return;
    try {
      // Same sentence as Mission 13: updates that record too, never a new one.
      await store.updateIdentity(trimmed || null);
    } catch (cause) {
      if (cause instanceof ValidationError || cause instanceof ConflictError) {
        // Put the saved sentence back rather than leave a field that lies.
        setIdentity(profile.identity_statement ?? "");
        showToast(cause.message);
        return;
      }
      showToast("Couldn't save that. Please try again.", {
        retry: () => void saveIdentity(),
      });
    }
  }

  async function saveNotifications(enabled: boolean) {
    try {
      await store.updateProfile({ notifications_enabled: enabled });
    } catch {
      showToast("Couldn't save that. Please try again.", {
        retry: () => void saveNotifications(enabled),
      });
    }
  }

  async function toggleNotifications() {
    if (!profile) return;

    // The setting defaults to on, but a phone only gets reminders once it
    // has subscribed. On with no subscription: the tap subscribes this
    // phone; it doesn't switch reminders off (17 Dec).
    const needsThisPhone = support === "supported" && !pushOn;
    if (profile.notifications_enabled && !needsThisPhone) {
      await unsubscribeFromPush().catch(() => {});
      setPushOn(false);
      await saveNotifications(false);
      return;
    }

    // Turning on: ask for the device only once we have explained why.
    if (support === "supported") {
      if (getPermission() !== "granted") {
        setExplainerOpen(true);
        return;
      }
      setPushOn((await subscribeToPush()) === "granted");
    }
    await saveNotifications(true);
  }

  async function allowNotifications() {
    setSubscribing(true);
    const result = await subscribeToPush();
    setSubscribing(false);
    setExplainerOpen(false);
    setPushOn(result === "granted");
    if (result === "denied") {
      showToast(
        "Notifications are off for this site. We'll flag it in-app instead.",
      );
    }
    await saveNotifications(true);
  }

  async function keepInAppOnly() {
    setExplainerOpen(false);
    await saveNotifications(true);
  }

  /** none → MARK ORDERED → ordered → MARK RECEIVED → arrived → (reset). */
  async function advanceSetStatus() {
    if (!profile) return;
    const next =
      profile.set_status === "none"
        ? "ordered"
        : profile.set_status === "ordered"
          ? "arrived"
          : "none";
    try {
      await store.updateProfile({ set_status: next });
      if (next === "arrived") track("set_marked_arrived");
      track("set_status_selected", { setStatus: next });
    } catch {
      showToast("Couldn't save that. Please try again.");
    }
  }

  async function resetToNewUser() {
    try {
      await store.deleteAccount();
      router.replace("/welcome");
    } catch {
      showToast("Couldn't reset the app state.");
    }
  }

  /** Dev QA helper: land one declared+completed Proof on Missions 1–29. */
  async function seed29() {
    if (seeding) return;
    setSeeding(true);
    try {
      for (let n = 1; n <= 29; n += 1) {
        const def = getMissionDef(n);
        if (!def) continue;
        const exists = missions?.some(
          (m) => m.mission_number === n && m.status === "completed",
        );
        if (exists) continue;
        await store.saveRecord({
          mission_number: n,
          trigger: def.recommendedTrigger,
          text: `Seeded record for Mission ${n}`,
          confirmed: true,
          context: null,
          focus_area: n === 21 ? "Work" : null,
          frequency: n === 27 ? "Daily" : null,
          review_date: n === 27 ? tomorrowLocal() : null,
        });
      }
      showToast("Missions 1–29 completed.");
    } catch {
      showToast("Seeding stopped early — check the log.");
    } finally {
      setSeeding(false);
    }
  }

  async function signOut() {
    try {
      await store.signOut();
      router.replace("/welcome");
    } catch {
      showToast("Couldn't sign out. Please try again.", {
        retry: () => void signOut(),
      });
    }
  }

  async function deleteAccount() {
    setDeleting(true);
    try {
      await store.deleteAccount();
      await store.signOut();
      router.replace("/welcome?deleted=1");
    } catch {
      setDeleting(false);
      showToast("Couldn't delete your account. Please try again.", {
        retry: () => void deleteAccount(),
      });
    }
  }

  const reminderHelper =
    support === "ios-needs-install"
      ? "Add to Home Screen to enable notifications on iPhone"
      : profile.notifications_enabled && pushOn
        ? "Device notifications on"
        : support === "supported" && profile.notifications_enabled
          ? "Not on for this phone yet. Tap the switch to allow notifications."
          : "In-app reminders only";

  return (
    <main className="pt-4">
      <Headline>SETTINGS</Headline>

      <Group title="Profile">
        <Field
          label="Name"
          value={name}
          onChange={setName}
          onBlur={saveName}
          maxLength={60}
        />
        <Field
          label="The man I am becoming"
          value={identity}
          onChange={setIdentity}
          onBlur={saveIdentity}
          maxLength={280}
          multiline
          rows={2}
        />
        <div>
          <p className="eyebrow mb-2 text-ink-2">Email</p>
          <p className="text-[17px] text-ink-1">{profile.email ?? "—"}</p>
        </div>
      </Group>

      <Group title="Notifications">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[17px] text-ink-0">Daily Mission Reminder</p>
            <p className="mt-1 text-[13px] text-ink-2">
              One reminder a day.
            </p>
            <p className="mt-1 text-[13px] text-ink-2">{reminderHelper}</p>
          </div>
          {/* 48px hit area around a 32px track. */}
          <button
            type="button"
            role="switch"
            aria-checked={profile.notifications_enabled}
            aria-label="Daily Mission Reminder"
            onClick={toggleNotifications}
            className="flex h-12 w-14 shrink-0 items-center justify-center"
          >
            <span
              className={cn(
                "relative block h-8 w-14 rounded-full border transition-colors",
                profile.notifications_enabled
                  ? "border-[var(--gold-500)] bg-[rgba(201,166,72,.25)]"
                  : "border-[var(--line)] bg-[rgba(18,23,34,.6)]",
              )}
            >
              <span
                className={cn(
                  "absolute top-1 h-6 w-6 rounded-full transition-all",
                  profile.notifications_enabled
                    ? "left-7 bg-gold-gradient"
                    : "left-1 bg-[var(--ink-2)]",
                )}
              />
            </span>
          </button>
        </div>
      </Group>

      <Group title="Mission Fragrances Guide">
        <LinkRow label="How to play" onClick={() => router.push("/onboarding")} />
        <LinkRow
          label="How It Works: The S.T.A.R. System"
          onClick={() => router.push("/how-it-works")}
        />
        <LinkRow
          label="Using Your Set"
          onClick={() => router.push("/using-your-set")}
        />
        {/* Keyed by status: the line must remount, not swap in place, or iOS
            Safari can splice old and new text inside the glass card. */}
        <div
          key={profile.set_status}
          className="flex items-center justify-between gap-4"
        >
          <div>
            <p className="text-[17px] text-ink-0">My Set Status</p>
            <p className="mt-1 text-[13px] text-ink-2">
              {profile.set_status === "arrived"
                ? "Enjoy your Mission Fragrances set."
                : profile.set_status === "ordered"
                  ? "Your order is on the way."
                  : "Ordered your set? Mark it here."}
            </p>
          </div>
          <Button
            variant={profile.set_status === "arrived" ? "ghost" : "secondary"}
            full={false}
            className="min-h-12 px-4 text-[13px] whitespace-nowrap"
            onClick={() => void advanceSetStatus()}
          >
            {profile.set_status === "none"
              ? "MARK ORDERED"
              : profile.set_status === "ordered"
                ? "MARK RECEIVED"
                : "Change"}
          </Button>
        </div>
        {!profile.owns_set && (
          <LinkRow
            label="Get Mission Fragrances"
            onClick={() => window.open(PRODUCT.url, "_blank", "noopener,noreferrer")}
          />
        )}
      </Group>

      {/* Share rows removed (Antonio, 25 Nov); saving to the phone stays. */}
      <Group title="On your phone">
        <SaveAsApp
          trigger={(open) => (
            <LinkRow label="Save as an app on your phone" onClick={open} />
          )}
        />
      </Group>

      {!isDemo() && (
        <Group title="Usage data">
          <UsageSetting />
        </Group>
      )}

      <Group title="Legal & support">
        <a
          href={LEGAL_PRIVACY_URL}
          className="flex min-h-12 items-center text-[17px] text-ink-0"
        >
          Privacy Policy
        </a>
        <a
          href={LEGAL_TERMS_URL}
          className="flex min-h-12 items-center text-[17px] text-ink-0"
        >
          Terms
        </a>
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="flex min-h-12 items-center text-[17px] text-ink-0"
        >
          Support
        </a>
      </Group>

      {DEV_TOOLS && (
        <Group title="Developer">
          <Button variant="secondary" onClick={() => void resetToNewUser()}>
            Reset to new user
          </Button>
          <Button
            variant="secondary"
            loading={seeding}
            onClick={() => void seed29()}
          >
            Seed Missions 1–29 complete
          </Button>
        </Group>
      )}

      <Group title="Account">
        <Button variant="secondary" onClick={signOut}>
          Sign out
        </Button>
        <Button variant="danger" onClick={() => setConfirmDelete(true)}>
          Delete Account
        </Button>
      </Group>

      <p className="mt-8 text-center text-[13px] text-ink-2">
        Mission Fragrances · {formatVersion(pkg.version)}
      </p>

      <Sheet
        open={explainerOpen}
        title={REMINDER_EXPLAINER_TITLE}
        onClose={() => void keepInAppOnly()}
      >
        <ReminderExplainer
          loading={subscribing}
          onAllow={() => void allowNotifications()}
          onNotNow={() => void keepInAppOnly()}
        />
      </Sheet>

      <Sheet
        open={confirmDelete}
        title="DELETE YOUR ACCOUNT?"
        note="This permanently deletes your profile and every proof you've logged. This can't be undone."
        onClose={() => setConfirmDelete(false)}
      >
        <Button variant="danger" loading={deleting} onClick={deleteAccount}>
          DELETE MY ACCOUNT
        </Button>
        <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
          Cancel
        </Button>
      </Sheet>
    </main>
  );
}
