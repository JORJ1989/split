export class PbfError extends Error {
  constructor(message, { offset, cause } = {}) {
    super(offset === undefined ? message : `${message} (file offset ${offset})`, { cause });
    this.name = 'PbfError';
    this.offset = offset;
  }
}
