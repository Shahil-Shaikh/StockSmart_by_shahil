export class AppError extends Error {
  constructor(message, statusCode = 400, fields = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.fields = fields; // optional { fieldName: 'message' } map for forms
  }
}
