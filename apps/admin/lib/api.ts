export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({ error: "Réponse du serveur illisible." }));
  if (!response.ok) throw new ApiError(data.error || "La requête a échoué.", response.status);
  return data as T;
}
export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Une erreur est survenue.";
