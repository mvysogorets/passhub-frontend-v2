import React from "react";
import { lastModified } from "../lib/utils";

function BankCardItem(props) {
  const item = props.item;

  const showModal = () => {
    props.showModal(props.item);
  };

  function dragStart(ev) {
    // Change the source element's background color to signify drag has started
    // ev.currentTarget.style.border = "dashed";
    ev.dataTransfer.setData("application/json", JSON.stringify(item));
    // Tell the browser both copy and move are possible
    ev.effectAllowed = "copyMove";
  }

  //  const trClass = props.searchMode ? "search-mode d-flex" : "d-flex";

  let trClass = props.searchMode ? "search-mode" : "";
  trClass += props.newItem ? "new-item" : "";

  let itemName = item.cleartext[1];

  const td1 = (

    <>
      <div style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
        <svg
          width="24"
          height="24"
          className="itemIcon"
          style={{ stroke: "none", cursor: "move", fill: "var(--icon-stroke)" }}
        >
          <use href="#credit_card"></use>
        </svg>
        {item?.decryptionError ? (<span style={{ color: "red" }}> {itemName} </span>) : (itemName)}
      </div>
      {props.searchMode && (
        <div className="search-path">
          {item.path.map((e) => e[0]).join(" > ")}
        </div>
      )}
    </>
  )
  return (
    <tr className={trClass} style={{ alignItems: "center" }}>
      <td
        draggable
        id={`drag${item._id}`}
        onDragStart={dragStart}
        colSpan="3"
        className="d-none d-xl-table-cell item-name-td"
        onClick={showModal}
        style={{ cursor: "pointer" }}
      >

        {td1}
      </td>
      <td
        draggable
        id={`drag${item._id}`}
        onDragStart={dragStart}
        colSpan="2"
        className="d-none d-md-table-cell d-xl-none item-name-td"
        onClick={showModal}
        style={{ cursor: "pointer" }}
      >
        {td1}
      </td>
      <td
        draggable
        id={`drag${item._id}`}
        onDragStart={dragStart}
        className="d-md-none item-name-td"
        onClick={showModal}
        style={{ cursor: "pointer" }}
      >
        {td1}
      </td>

      <td className="d-none d-lg-table-cell column-modified">
        {lastModified(item)}
      </td>
    </tr>
  );
}

export default BankCardItem;
