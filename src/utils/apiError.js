// Turns a failed API call into one readable message.
// The backend sends { error: "..." } for normal errors and
// { fieldName: "message" } for form validation errors.
export const getApiErrorMessage = (
    error,
    fallback = "Something went wrong. Please try again."
) => {
    const data = error?.response?.data;

    if (!data) {
        return error?.request
            ? "Cannot reach the server. Check your connection."
            : fallback;
    }

    if (typeof data.error === "string") return data.error;
    if (typeof data.message === "string") return data.message;

    const firstFieldMessage = Object.values(data).find(
        (value) => typeof value === "string"
    );

    return firstFieldMessage || fallback;
};