// Every error the API returns has this shape: { error: { code, message } }.
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const badRequest = (message) => new ApiError(400, 'bad_request', message);
export const unauthorized = () => new ApiError(401, 'unauthorized', 'Log in first.');
export const forbidden = () => new ApiError(403, 'forbidden', 'You are not allowed to do this.');
export const notFound = (what) => new ApiError(404, 'not_found', `${what} not found.`);
export const conflict = (message) => new ApiError(409, 'conflict', message);
