import type { ErrorRequestHandler } from "express";

const errorMiddleware: ErrorRequestHandler = (
    err,
    _req,
    res,
    next
) => {
    console.error(err);

    if (res.headersSent) {
        next(err);
        return;
    }

    res.status(500).json({
        message: "Internal server error",
    });
};

export default errorMiddleware;
