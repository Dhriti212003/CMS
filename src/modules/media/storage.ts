import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { MediaModel, type IMedia } from "./model";

export interface StoreMediaPayload {
  title: string;
  originalFileName: string;
  fileName: string;
  data: Buffer;
  mimeType: string;
  originalSize: number;
  size: number;
  width: number;
  height: number;
  altText: string;
  source: string;
  sourceUrl: string;
  creator: string;
  licenseType: string;
  licenseUrl: string;
  licenseInformation: string;
  attributionRequirements: string;
  commercialUse: string;
  assetType: string;
  verificationStatus: string;
  verificationNotes: string;
  verifiedBy: string | null;
  verifiedAt: Date | null;
  uploadedBy: string;
}

export interface IMediaStorage {
  save(payload: StoreMediaPayload): Promise<IMedia>;
  getBinaryById(
    id: string
  ): Promise<{ data: Buffer; mimeType: string; updatedAt: Date; fileName: string } | null>;
  deleteById(id: string): Promise<boolean>;
}

/**
 * Initial zero-cost storage implementation backed by MongoDB Binary storage.
 * Content models only store Media ObjectIds so a future move to S3/R2 only
 * requires implementing IMediaStorage.
 */
export class MongoDBMediaStorage implements IMediaStorage {
  async save(payload: StoreMediaPayload): Promise<IMedia> {
    await connectDB();
    return MediaModel.create({
      ...payload,
      uploadedBy: new mongoose.Types.ObjectId(payload.uploadedBy),
    });
  }

  async getBinaryById(id: string) {
    await connectDB();
    const doc = await MediaModel.findById(id)
      .select("+data mimeType updatedAt fileName")
      .lean();
    if (!doc || !doc.data) return null;

    // Mongoose lean returns Binary or Buffer depending on driver version
    const rawData = doc.data as unknown as { buffer?: Buffer } | Buffer;
    const dataBuffer = Buffer.isBuffer(rawData)
      ? rawData
      : Buffer.from(rawData.buffer ?? []);

    return {
      data: dataBuffer,
      mimeType: doc.mimeType,
      updatedAt: new Date(doc.updatedAt),
      fileName: doc.fileName,
    };
  }

  async deleteById(id: string): Promise<boolean> {
    await connectDB();
    const result = await MediaModel.deleteOne({ _id: id });
    return result.deletedCount === 1;
  }
}

export const mediaStorage: IMediaStorage = new MongoDBMediaStorage();
