import { redirect, type ActionFunctionArgs } from "react-router";
import { api, ApiError } from "../api/client";
import type { User } from "../api/types";
import { wordsFor } from "../api/words";
import { passwordRefusal } from "./passwordRules";

// /account's action. Deleting the account says so with its intent, read first: every session ends
// with it, so there is nothing left to show here, and the person goes to /login. So do a new timezone
// and a new password, which is checked here before it is sent. Anything else hands a project over, keeping the asker on as an Associate: the account may yet be kept. After it, the
// router reloads the list, and the project has left it. A refusal goes back in Taskco's words
export async function accountAction({ request }: ActionFunctionArgs) {
    const form = await request.formData();

    try {
        if (form.get("intent") === "delete-account") {
            await api<{ scheduledFor: string }>("POST", "/account/deletion");
            return redirect("/login");
        }

        if (form.get("intent") === "change-timezone") {
            await api<{ user: User }>("PUT", "/account/timezone", { timezone: form.get("timezone") });
            return { saved: true };
        }

        if (form.get("intent") === "change-password") {
            const refusal = passwordRefusal(String(form.get("email")), String(form.get("newPassword")));
            if (refusal) {
                return { refusal };
            }
            await api<void>("PUT", "/account/password", {
                currentPassword: form.get("currentPassword"),
                newPassword: form.get("newPassword"),
            });
            return { changedAt: Date.now() };
        }

        await api<void>("POST", `/projects/${form.get("projectId")}/transfer`, {
            toUserId: form.get("toUserId"),
            outgoing: "stay",
        });
        return null;
    } catch (error) {
        if (error instanceof ApiError) {
            // The register page's words point at the list below them; here the list is above
            if (error.code === "unknown-timezone") {
                return { refusal: "Taskco doesn't know that timezone. Choose another." };
            }
            return { refusal: wordsFor(error.code) };
        }
        throw error;
    }
}