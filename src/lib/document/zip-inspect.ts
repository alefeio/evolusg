import { inflateRawSync } from "node:zlib";

/**
 * Extrai uma entrada de um ZIP OOXML (DOCX) sem dependência extra.
 * Suficiente para validação de testes — não é um unzipper genérico.
 */
export function readZipEntryText(bytes: Uint8Array, entryName: string): string {
  const buffer = Buffer.from(bytes);
  let offset = 0;

  while (offset + 30 <= buffer.length) {
    const signature = buffer.readUInt32LE(offset);
    if (signature !== 0x04034b50) {
      break;
    }

    const method = buffer.readUInt16LE(offset + 8);
    const flags = buffer.readUInt16LE(offset + 6);
    const compSize = buffer.readUInt32LE(offset + 18);
    const nameLen = buffer.readUInt16LE(offset + 26);
    const extraLen = buffer.readUInt16LE(offset + 28);
    const name = buffer
      .subarray(offset + 30, offset + 30 + nameLen)
      .toString("utf8");
    const dataStart = offset + 30 + nameLen + extraLen;

    if (flags & 0x08) {
      throw new Error("ZIP data descriptor não suportado neste inspector de teste");
    }

    const data = buffer.subarray(dataStart, dataStart + compSize);
    offset = dataStart + compSize;

    if (name !== entryName && !name.endsWith(entryName)) {
      continue;
    }

    if (method === 0) {
      return data.toString("utf8");
    }
    if (method === 8) {
      return inflateRawSync(data).toString("utf8");
    }
    throw new Error(`Método ZIP não suportado: ${method}`);
  }

  throw new Error(`Entrada ZIP não encontrada: ${entryName}`);
}
