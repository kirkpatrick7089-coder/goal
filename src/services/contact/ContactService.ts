import Contacts from 'react-native-contacts';
import { PermissionsAndroid, Platform } from 'react-native';
import { Contact } from '@models/types';
import DatabaseService from '@services/database/DatabaseService';

class ContactService {
  private static instance: ContactService;
  private dbService: DatabaseService;

  private constructor() {
    this.dbService = DatabaseService.getInstance();
  }

  public static getInstance(): ContactService {
    if (!ContactService.instance) {
      ContactService.instance = new ContactService();
    }
    return ContactService.instance;
  }

  /**
   * Request contacts permissions
   */
  public async requestPermissions(): Promise<boolean> {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
          {
            title: 'Contacts Permission',
            message: 'This app needs access to your contacts to help you schedule payments.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );

        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } else {
        const permission = await Contacts.requestPermission();
        return permission === 'authorized';
      }
    } catch (error) {
      console.error('Error requesting contacts permission:', error);
      return false;
    }
  }

  /**
   * Get all device contacts
   */
  public async getDeviceContacts(): Promise<any[]> {
    const hasPermission = await this.requestPermissions();
    if (!hasPermission) {
      throw new Error('Contacts permission not granted');
    }

    try {
      const contacts = await Contacts.getAll();
      return contacts;
    } catch (error) {
      console.error('Error getting contacts:', error);
      throw error;
    }
  }

  /**
   * Search device contacts by name
   */
  public async searchDeviceContacts(searchTerm: string): Promise<any[]> {
    const hasPermission = await this.requestPermissions();
    if (!hasPermission) {
      throw new Error('Contacts permission not granted');
    }

    try {
      const contacts = await Contacts.getContactsMatchingString(searchTerm);
      return contacts;
    } catch (error) {
      console.error('Error searching contacts:', error);
      throw error;
    }
  }

  /**
   * Create app contact
   */
  public async createContact(contact: Contact): Promise<number> {
    const db = this.dbService.getDatabase();

    const result = await db.executeSql(
      `INSERT INTO contacts (name, phone, upi_id, category, is_favorite)
       VALUES (?, ?, ?, ?, ?)`,
      [
        contact.name,
        contact.phone || null,
        contact.upi_id || null,
        contact.category || null,
        contact.is_favorite ? 1 : 0,
      ]
    );

    return result[0].insertId;
  }

  /**
   * Get all app contacts
   */
  public async getContacts(filters?: {
    category?: string;
    isFavorite?: boolean;
  }): Promise<Contact[]> {
    const db = this.dbService.getDatabase();

    let query = 'SELECT * FROM contacts WHERE 1=1';
    const params: any[] = [];

    if (filters?.category) {
      query += ' AND category = ?';
      params.push(filters.category);
    }

    if (filters?.isFavorite !== undefined) {
      query += ' AND is_favorite = ?';
      params.push(filters.isFavorite ? 1 : 0);
    }

    query += ' ORDER BY name ASC';

    const result = await db.executeSql(query, params);

    const contacts: Contact[] = [];
    for (let i = 0; i < result[0].rows.length; i++) {
      contacts.push(this.mapRowToContact(result[0].rows.item(i)));
    }

    return contacts;
  }

  /**
   * Get contact by ID
   */
  public async getContact(id: number): Promise<Contact | null> {
    const db = this.dbService.getDatabase();

    const result = await db.executeSql('SELECT * FROM contacts WHERE id = ?', [id]);

    if (result[0].rows.length === 0) {
      return null;
    }

    return this.mapRowToContact(result[0].rows.item(0));
  }

  /**
   * Update contact
   */
  public async updateContact(id: number, updates: Partial<Contact>): Promise<void> {
    const db = this.dbService.getDatabase();

    const setClause: string[] = [];
    const params: any[] = [];

    if (updates.name) {
      setClause.push('name = ?');
      params.push(updates.name);
    }

    if (updates.phone !== undefined) {
      setClause.push('phone = ?');
      params.push(updates.phone);
    }

    if (updates.upi_id !== undefined) {
      setClause.push('upi_id = ?');
      params.push(updates.upi_id);
    }

    if (updates.category !== undefined) {
      setClause.push('category = ?');
      params.push(updates.category);
    }

    if (updates.is_favorite !== undefined) {
      setClause.push('is_favorite = ?');
      params.push(updates.is_favorite ? 1 : 0);
    }

    setClause.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    await db.executeSql(
      `UPDATE contacts SET ${setClause.join(', ')} WHERE id = ?`,
      params
    );
  }

  /**
   * Delete contact
   */
  public async deleteContact(id: number): Promise<void> {
    const db = this.dbService.getDatabase();
    await db.executeSql('DELETE FROM contacts WHERE id = ?', [id]);
  }

  /**
   * Update payment statistics for contact
   */
  public async updatePaymentStats(
    contactId: number,
    amount: number,
    date: Date
  ): Promise<void> {
    const db = this.dbService.getDatabase();

    await db.executeSql(
      `UPDATE contacts
       SET last_paid_date = ?,
           total_paid = total_paid + ?,
           payment_count = payment_count + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [date.toISOString(), amount, contactId]
    );
  }

  /**
   * Get frequent payees
   */
  public async getFrequentPayees(limit: number = 10): Promise<Contact[]> {
    const db = this.dbService.getDatabase();

    const result = await db.executeSql(
      `SELECT * FROM contacts
       WHERE payment_count > 0
       ORDER BY payment_count DESC, last_paid_date DESC
       LIMIT ?`,
      [limit]
    );

    const contacts: Contact[] = [];
    for (let i = 0; i < result[0].rows.length; i++) {
      contacts.push(this.mapRowToContact(result[0].rows.item(i)));
    }

    return contacts;
  }

  /**
   * Search app contacts
   */
  public async searchContacts(searchTerm: string): Promise<Contact[]> {
    const db = this.dbService.getDatabase();

    const result = await db.executeSql(
      `SELECT * FROM contacts
       WHERE name LIKE ? OR phone LIKE ? OR upi_id LIKE ?
       ORDER BY name ASC
       LIMIT 50`,
      [`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`]
    );

    const contacts: Contact[] = [];
    for (let i = 0; i < result[0].rows.length; i++) {
      contacts.push(this.mapRowToContact(result[0].rows.item(i)));
    }

    return contacts;
  }

  /**
   * Import contact from device
   */
  public async importFromDevice(deviceContactId: string): Promise<number> {
    const hasPermission = await this.requestPermissions();
    if (!hasPermission) {
      throw new Error('Contacts permission not granted');
    }

    try {
      const deviceContact = await Contacts.getContactById(deviceContactId);

      const contact: Contact = {
        name: deviceContact.displayName || deviceContact.givenName || 'Unknown',
        phone: deviceContact.phoneNumbers?.[0]?.number,
      };

      return await this.createContact(contact);
    } catch (error) {
      console.error('Error importing contact:', error);
      throw error;
    }
  }

  /**
   * Map database row to Contact object
   */
  private mapRowToContact(row: any): Contact {
    return {
      id: row.id,
      name: row.name,
      phone: row.phone,
      upi_id: row.upi_id,
      category: row.category,
      last_paid_date: row.last_paid_date ? new Date(row.last_paid_date) : undefined,
      total_paid: row.total_paid,
      payment_count: row.payment_count,
      is_favorite: Boolean(row.is_favorite),
      created_at: new Date(row.created_at),
      updated_at: new Date(row.updated_at),
    };
  }
}

export default ContactService;
