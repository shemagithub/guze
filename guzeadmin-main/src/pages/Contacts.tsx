import { HiOutlinePhone, HiOutlineUser, HiOutlineTrash, HiOutlineEye, HiOutlinePlus } from "react-icons/hi2";
import { useState, useEffect } from "react";
import { TablePaginationFooter } from "../components";
import { useClientPagination } from "../hooks/useClientPagination";
import { useConfirmDialog } from "../hooks/useConfirmDialog";

interface Contact {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

const Contacts = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [showModal, setShowModal] = useState(false);
  const { confirm, confirmDialog } = useConfirmDialog();
  

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems,
    paginatedItems,
  } = useClientPagination(contacts);

  const API_BASE_URL = 'https://backend.guzekustomz.com/api';

  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/contact`);
      if (response.ok) {
        const data = await response.json();
        setContacts(data.contacts || []);
      } else {
        setError('Failed to fetch contacts');
      }
    } catch (err) {
      setError('Error fetching contacts');
      console.error('Error fetching contacts:', err);
    } finally {
      setLoading(false);
    }
  };


  const handleDelete = async (id: number, label?: string) => {
    const ok = await confirm({
      title: "Delete contact",
      message: (
        <>
          Are you sure you want to delete{" "}
          <span className="font-semibold text-primary dark:text-secondary">
            {label || `contact #${id}`}
          </span>
          ?
        </>
      ),
      warning: "This action cannot be undone.",
      confirmLabel: "Delete contact",
      variant: "danger",
    });
    if (!ok) return;

    try {
      const response = await fetch(`${API_BASE_URL}/contact/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setSuccess('Contact deleted successfully!');
        fetchContacts(); // Refresh the list
      } else {
        setError('Failed to delete contact');
      }
    } catch (err) {
      setError('Error deleting contact');
      console.error('Error deleting contact:', err);
    }
  };

  const handleView = (contact: Contact) => {
    setSelectedContact(contact);
    setShowModal(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };




  return (
    <div className="guze-page w-full min-w-0">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <HiOutlinePhone className="text-3xl text-blue-600 dark:text-blue-400" />
            <h3 className="text-3xl dark:text-secondary text-primary font-bold max-sm:text-2xl">
              Contacts
            </h3>
          </div>
          <p className="text-gray-600 dark:text-gray-400 text-lg max-sm:text-base">
            Manage contact submissions and get in touch with our team
          </p>
        </div>

        {/* Success/Error Messages */}
        {success && (
          <div className="mb-6 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
            {success}
          </div>
        )}
        {error && (
          <div className="mb-6 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Contact Submissions Table */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h4 className="text-xl font-bold text-primary dark:text-secondary flex items-center gap-2">
              <HiOutlineUser className="text-blue-600" />
              Contact Submissions ({contacts.length})
            </h4>
            <button
              onClick={fetchContacts}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors font-medium flex items-center gap-2"
            >
              <HiOutlinePlus className="text-lg" />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="bg-white dark:bg-primary-dark rounded-xl p-8 shadow-lg border border-gray-200 dark:border-gray-600 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">Loading contacts...</p>
            </div>
          ) : contacts.length === 0 ? (
            <div className="bg-white dark:bg-primary-dark rounded-xl p-8 shadow-lg border border-gray-200 dark:border-gray-600 text-center">
              <HiOutlineUser className="text-4xl text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">No contact submissions yet</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-primary-dark rounded-xl shadow-lg border border-gray-200 dark:border-gray-600 overflow-hidden">
              <div className="guze-table-scroll table-responsive">
                <div className="guze-table-scroll"><table className="guze-table">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Phone
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Submitted
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-primary-dark divide-y divide-gray-200 dark:divide-gray-600">
                    {paginatedItems.map((contact) => (
                      <tr key={contact.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-primary dark:text-secondary">
                            {contact.first_name} {contact.last_name}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-primary dark:text-secondary">
                            {contact.email}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-primary dark:text-secondary">
                            {contact.phone || 'Not provided'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-primary dark:text-secondary">
                            {formatDate(contact.created_at)}
              </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleView(contact)}
                              className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                              title="View Details"
                            >
                              <HiOutlineEye className="text-lg" />
                            </button>
                            <button
                              onClick={() => handleDelete(contact.id, `${contact.first_name} ${contact.last_name}`)}
                              className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                              title="Delete Contact"
                            >
                              <HiOutlineTrash className="text-lg" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>

              <TablePaginationFooter
                currentPage={page}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                className="border-t border-gray-200 px-4 dark:border-gray-600"
              />
            </div>
          )}
        </div>
   
        

      {/* Contact Details Modal */}
      {showModal && selectedContact && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-primary-dark rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-primary dark:text-secondary">
                  Contact Details
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                    Full Name
                  </label>
                  <p className="text-lg text-primary dark:text-secondary">
                    {selectedContact.first_name} {selectedContact.last_name}
                  </p>
                </div>

              <div>
                  <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                  Email
                </label>
                  <p className="text-primary dark:text-secondary">
                    {selectedContact.email}
                  </p>
              </div>

              <div>
                  <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                    Phone
                </label>
                  <p className="text-primary dark:text-secondary">
                    {selectedContact.phone || 'Not provided'}
                  </p>
              </div>

                {selectedContact.notes && (
              <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                  Message
                </label>
                    <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                      <p className="text-primary dark:text-secondary whitespace-pre-wrap">
                        {selectedContact.notes}
                </p>
              </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Submitted
                    </label>
                    <p className="text-primary dark:text-secondary">
                      {formatDate(selectedContact.created_at)}
                </p>
              </div>
              <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Last Updated
                    </label>
                    <p className="text-primary dark:text-secondary">
                      {formatDate(selectedContact.updated_at)}
                    </p>
            </div>
          </div>
        </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    handleDelete(selectedContact.id, `${selectedContact.first_name} ${selectedContact.last_name}`);
                    setShowModal(false);
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                >
                  Delete Contact
                </button>
          </div>
        </div>
      </div>
        </div>
      )}
      {confirmDialog}
    </div>
  );
};

export default Contacts; 