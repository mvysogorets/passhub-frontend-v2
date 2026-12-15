import React from "react";

import { lastModified } from "../lib/utils";

function PasskeyItem(props) {
  const item = props.item;

  const showModal = () => {
    props.showModal(item);
  };

  function dragStart(ev) {
    // Change the source element's background color to signify drag has started
    //ev.currentTarget.style.border = "dashed";
    ev.dataTransfer.setData("application/json", JSON.stringify(item));
    // Tell the browser both copy and move are possible
    ev.effectAllowed = "copyMove";
  }

  const td1 = (
    <>
      <div
        draggable
        id={`drag${item._id}`}
        onDragStart={dragStart}
        style={{ overflow: "hidden", textOverflow: "ellipsis" }}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 20 20"
          className="itemIcon"
          style={{ cursor: "move", fill: "none" }}
        >
          <path d="M4.5 16c-.414 0-.766-.148-1.059-.441A1.443 1.443 0 0 1 3 14.5V14c0-.32.086-.621.262-.906.172-.285.41-.524.718-.719.762-.445 1.57-.785 2.422-1.02a9.6 9.6 0 0 1 3.375-.324c.258.02.52.051.786.094.124.027.23.09.312.188a.618.618 0 0 1 .145.355c.058.5.19.973.406 1.414.215.445.504.84.867 1.188.066.07.129.152.176.246.047.093.074.199.074.312v.414a.733.733 0 0 1-.219.54.716.716 0 0 1-.531.218ZM9 10a2.898 2.898 0 0 1-2.125-.875A2.898 2.898 0 0 1 6 7c0-.832.293-1.543.875-2.125A2.898 2.898 0 0 1 9 4c.832 0 1.543.293 2.125.875C11.707 5.457 12 6.168 12 7c0 .832-.293 1.543-.875 2.125A2.898 2.898 0 0 1 9 10Zm6.781 1.285a.716.716 0 0 0 .219-.531c0-.211-.07-.39-.215-.535a.716.716 0 0 0-.531-.219c-.211 0-.39.07-.535.215a.716.716 0 0 0-.219.531c0 .211.07.39.215.535.14.145.32.219.531.219.211 0 .39-.07.535-.215Zm-.433 6.938-.743-.743a1.217 1.217 0 0 1-.105-.25v-3.355a2.615 2.615 0 0 1-1.438-.957 2.666 2.666 0 0 1-.562-1.672c0-.758.27-1.406.809-1.941a2.651 2.651 0 0 1 1.945-.805c.762 0 1.41.27 1.945.805.535.539.801 1.187.801 1.945 0 .59-.172 1.117-.512 1.578-.343.457-.777.79-1.3.985l.66.66c.074.074.109.168.109.277 0 .11-.035.203-.105.273l-.579.579a.374.374 0 0 0-.105.273c0 .11.035.203.105.273l.579.579c.07.07.105.164.105.273 0 .11-.035.203-.11.277l-.945.946a.377.377 0 0 1-.277.109.377.377 0 0 1-.277-.11Zm0 0" />
        </svg>
        {item.cleartext[0]}
      </div>
      {props.searchMode && (
        <div className="search-path">
          {item.path.map((e) => e[0]).join(" > ")}
        </div>
      )}
    </>
  )

  let trClass = props.searchMode ? "search-mode" : "";
  trClass += props.newItem ? "new-item" : "";

  const title = item.cleartext?.[0] || "Passkey";
  const username = item.cleartext?.[2] || "";
  const rpId = item.cleartext?.[4] || "";

  return (
    <tr className={trClass} style={{ alignItems: "center" }}>
      <td
        className="item-name-td"
        onClick={showModal}
        style={{ cursor: "pointer" }}
      >
        {td1}
      </td>
      {/*
      <td
        className="item-name-td"
        onClick={showDetails}
        style={{ cursor: "pointer" }}
      >


        <div
          id={`drag${item._id}`}
          style={{ overflow: "hidden", textOverflow: "ellipsis" }}
        >
          <svg
            width="24"
            height="24"
            className="itemIcon"
          >
            <use href="#i-key"></use>
          </svg>
          {title}
        </div>
        {props.searchMode && (
          <div className="search-path">
            {item.path.map((e) => e[0]).join(" > ")}
          </div>
        )}
      </td>
*/}
      <td className="d-none d-xl-table-cell">{username}</td>
      <td className="d-none d-md-table-cell login-item-link"><a href={rpId} style={{ color: "var(--link-color)", textDecoration: "none" }} target="_blank">{rpId}</a></td>
      <td className="d-none d-lg-table-cell column-modified">
        {lastModified(item)}
      </td>
    </tr >
  );
}

export default PasskeyItem;
