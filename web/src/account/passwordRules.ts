import { wordsFor } from "../api/words";

// The API's rules for a password, checked in the browser before anything is sent, in Taskco's words
export function passwordRefusal(email: string, password: string): string | null {
    if (password.length < 8 || password.length > 128) {
        return "A password needs 8 to 128 characters.";
    }
    if (password.toLowerCase() === email.toLowerCase()) {
        return wordsFor("password-is-email");
    }
    return null;
}
