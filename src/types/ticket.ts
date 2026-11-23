export interface RequestItem {
    part_id?: string;
    name?: string;
    description?: string;
    manufacturer_id?: string;
    quantity: number;
}

export type TicketStatus =
    | "requested"
    | "processed"
    | "received"
    | "cancelled";

export interface TicketItem {
    id: number;
    ticket_id: number;
    part_id: string | null;
    name: string | null;
    description: string | null;
    manufacturer_id: string | null;
    quantity: number;
    photo: Buffer | null;
}

export interface Ticket {
    id: number;
    requester_id: string;
    updater_id: string | null;
    machine_id: string | null;
    status: TicketStatus;
    created_at: Date;
    updated_at: Date;
    needed_by: Date | null;
    items: RequestItem[];
}
