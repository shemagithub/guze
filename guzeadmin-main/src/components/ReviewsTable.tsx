import { nanoid } from "nanoid";
import { HiStar } from "react-icons/hi";
import { reviewsAdminItems } from "../utils/data";
import { GuzeTable, TableActions, TableCellUser } from "./table";

const renderStars = (rating: number) => {
  const stars = [];
  for (let i = 0; i < rating; i++) {
    stars.push(<HiStar key={i} className="text-amber-400" />);
  }
  return stars;
};

const ReviewsTable = () => {
  return (
    <GuzeTable title="Reviews" count={reviewsAdminItems.length}>
      <thead>
        <tr>
          <th className="guze-table-th-check" scope="col">
            <span className="sr-only">Select</span>
          </th>
          <th scope="col">User</th>
          <th scope="col">Rating</th>
          <th scope="col">Product</th>
          <th scope="col">Date</th>
          <th scope="col" className="text-right">
            Actions
          </th>
        </tr>
      </thead>
      <tbody>
        {reviewsAdminItems.map((item) => (
          <tr key={nanoid()}>
            <td>
              <input type="checkbox" className="guze-table-checkbox" aria-label="Select row" />
            </td>
            <td>
              <TableCellUser name={item.user.name} imageUrl={item.user.imageUrl} />
            </td>
            <td>
              <div className="flex">{renderStars(item.rating)}</div>
            </td>
            <td>
              <span className="font-medium text-gray-700">{item.product}</span>
            </td>
            <td>
              <span className="text-gray-500">{item.lastLogin}</span>
            </td>
            <td>
              <TableActions
                editTo="/reviews/edit"
                viewTo="/reviews"
                onDelete={() => {}}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </GuzeTable>
  );
};

export default ReviewsTable;
