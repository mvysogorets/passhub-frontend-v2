import { lastModified } from "../lib/utils";

function DecryptedWithErrorsItem(props) {
  const item = props.item;

  function showModal() {
    props.showModal(item);
  }

  const td1 = (
    <>
      <div
        style={{ overflow: "hidden", textOverflow: "ellipsis", opacity: 0.5 }}
        onClick={showModal}
      >
        <span className="error-message">decrypted with errors</span>
      </div>
    </>
  )

  return (
    <tr style={{ alignItems: "center" }}>
      <td
        colSpan="3"
        className="d-none d-xl-table-cell item-name-td"
      >
        {td1}
      </td>
      <td
        colSpan="2"
        className="d-none d-md-table-cell d-xl-none item-name-td"
      >
        {td1}
      </td>
      <td
        className="d-md-none item-name-td"
      >
        {td1}
      </td>
      <td className="d-none d-lg-table-cell column-modified">
        {item?.lastModified && lastModified(item)}
      </td>

    </tr>
  );
}

export default DecryptedWithErrorsItem;
