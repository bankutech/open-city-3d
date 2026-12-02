export interface StoredDbInquiry {
    id: string;
    name: string;
    email: string;
    message: string;
    deliveryMode: 'email-relayed' | 'webhook-relayed' | 'database-stored';
    createdAt: string;
}
export interface StoredDbProfile {
    clientId: string;
    mayaMeetings: number;
    lastHour: number;
    visitedBuildings: string[];
    updatedAt: string;
}
export interface LandmarkVisitStat {
    buildingId: string;
    visitCount: number;
    lastVisitedAt: string | null;
}
export interface OpenCityStore {
    databaseLabel?: string;
    ping(): boolean | Promise<boolean>;
    updateInquiryDelivery(id: string, mode: StoredDbInquiry['deliveryMode'], clientId?: string): void | Promise<void>;
    insertInquiry(entry: {
        id: string;
        clientId: string;
        name: string;
        email: string;
        message: string;
        deliveryMode: StoredDbInquiry['deliveryMode'];
        ipHash: string;
        createdAt: string;
    }): StoredDbInquiry | Promise<StoredDbInquiry>;
    listInquiriesByClient(clientId: string, limit?: number): StoredDbInquiry[] | Promise<StoredDbInquiry[]>;
    deleteInquiryByOwner(id: string, clientId: string): boolean | Promise<boolean>;
    getProfile(clientId: string): StoredDbProfile | Promise<StoredDbProfile>;
    upsertProfile(clientId: string, patch: {
        mayaMeetings?: number;
        lastHour?: number;
        visitedBuildings?: string[];
    }): StoredDbProfile | Promise<StoredDbProfile>;
    recordLandmarkVisit(buildingId: string): LandmarkVisitStat | null | Promise<LandmarkVisitStat | null>;
    getLandmarkStats(): LandmarkVisitStat[] | Promise<LandmarkVisitStat[]>;
    close(): void;
}
export declare class OpenCityDatabase implements OpenCityStore {
    databaseLabel: string;
    constructor(dbPath: string, databaseLabel?: string);
    ping(): boolean;
    updateInquiryDelivery(id: string, mode: StoredDbInquiry['deliveryMode']): void;
    insertInquiry(entry: {
        id: string;
        clientId: string;
        name: string;
        email: string;
        message: string;
        deliveryMode: StoredDbInquiry['deliveryMode'];
        ipHash: string;
        createdAt: string;
    }): StoredDbInquiry;
    listInquiriesByClient(clientId: string, limit?: number): StoredDbInquiry[];
    deleteInquiryByOwner(id: string, clientId: string): boolean;
    getProfile(clientId: string): StoredDbProfile;
    upsertProfile(clientId: string, patch: {
        mayaMeetings?: number;
        lastHour?: number;
        visitedBuildings?: string[];
    }): StoredDbProfile;
    recordLandmarkVisit(buildingId: string): LandmarkVisitStat | null;
    getLandmarkStats(): LandmarkVisitStat[];
    close(): void;
}
export declare function getSharedServerlessStore(): Promise<OpenCityStore>;
export declare function resetSharedServerlessStoreForTests(): void;
