export interface RequestItem {
    part_id?: string;
    name: string;
    description: string;
    manufacturer_id?: string;
    lead_time_days?: number | null;
    quantity: number;
    photo?: string | null;
}

export type TicketStatus =
    | "requested"
    | "processed"
    | "received-complete"
    | "received-partial"
    | "received-incomplete"
    | "cancelled";

export interface TicketItem {
    id: number;
    ticket_id: number;
    part_id: string | null;
    name: string;
    description: string;
    manufacturer_id: string | null;
    lead_time_days: number | null;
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
    delivery_destination: string;
    needed_by: string;
    delivery_issue_notes: string | null;
    partial_delivery_notes: string | null;
    items: (Omit<TicketItem, "photo"> & { photo: string | null })[];
}
