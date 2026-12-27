// Every way the server refuses a request. The app gets the code; what the reader sees is written in the module of the app
// that receives it, so none of these is an ErrorCode of core.contracts.

interface ServerError {
  readonly status: number;
  /** For whoever builds or repairs the app: what is wrong and what to do next. Never shown to the reader. */
  readonly message: string;
  /** What HTTP asks for beside this status. */
  readonly headers?: Readonly<Record<string, string>>;
}

/** The refusals, each with its HTTP status. A code is permanent: apps that are already installed react to it. */
export const SERVER_ERRORS = {
  PARAMETERS_INVALID: {
    status: 400,
    message: "The address has a part of the wrong form. Correct it and send the request again.",
  },
  BODY_INVALID: {
    status: 400,
    message: "What was sent has the wrong form. Correct it and send the request again.",
  },
  SIGN_IN_REQUIRED: {
    status: 401,
    message: "The request carries no valid sign-in. Sign in and send it again.",
    headers: { "WWW-Authenticate": "Bearer" },
  },
  // Does not say what is wrong with the proof: that would help only somebody who tries to make one.
  PROOF_REFUSED: {
    status: 403,
    message: "The proof of who signs in is not good. Ask for a new one and send it at once.",
  },
  NOT_OPEN_YET: {
    status: 403,
    message: "All places are taken: MOST_READERS in edge/wrangler.jsonc says how many there are.",
  },
  INVITE_NEEDED: {
    status: 403,
    message:
      "This account has no profile yet. A new one needs the invitation: send it as `invite`.",
  },
  ADDRESS_UNKNOWN: {
    status: 404,
    message:
      "The server has nothing at this address. Compare it with the files in edge/src/routes.",
  },
  // Says nothing about other readers: whether one of them has such a record is theirs to tell.
  RECORD_NOT_FOUND: {
    status: 404,
    message: "This reader has no such record. Check the kind and the id in the address.",
  },
  METHOD_NOT_ALLOWED: {
    status: 405,
    message: "This address does not know the method. The header Allow names those it knows.",
  },
  BODY_TOO_LARGE: {
    status: 413,
    message: "The body is larger than the server reads. Send it in smaller parts.",
  },
  PROFILE_FULL: {
    status: 413,
    message: "This reader has sent more than a profile can hold. Nothing was stored.",
  },
  ENOUGH_FOR_TODAY: {
    status: 429,
    message: "This reader has sent as many records as one day may hold. Send the rest tomorrow.",
    headers: { "Retry-After": "3600" },
  },
  BODY_NOT_JSON: {
    status: 415,
    message: "This address reads JSON. Send it with Content-Type: application/json.",
  },
  RATE_LIMITED: {
    status: 429,
    message: "Too many requests came from this network address. Wait as long as Retry-After says.",
  },
  INTERNAL: {
    status: 500,
    message: "The server failed. Send the request again later.",
  },
  TOO_SLOW: {
    status: 504,
    message: "The answer took too long. Send the request again.",
  },
} as const satisfies Readonly<Record<Uppercase<string>, ServerError>>;

/** Names one refusal. */
export type ServerErrorCode = keyof typeof SERVER_ERRORS;

/** The body of every refusal. */
export interface ErrorBody {
  readonly error: {
    readonly code: ServerErrorCode;
    readonly message: string;
    /**
     * The same id is in the line the server logs. Nothing keeps that log yet (`observability` in wrangler.jsonc), so
     * the line is seen only by someone who watches the server while it runs.
     */
    readonly requestId: string;
  };
}
