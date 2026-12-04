import {
  contextMenu,
} from "react-contexify";
import "react-contexify/dist/ReactContexify.css";

function Group(props) {

  const showGroupMenu = (e) => {
    contextMenu.show({
      id: "group-menu",
      event: e,
      props: { group: props.group },
    });
  };

  const displayName = props.group.name;
  const displayStyle = props.group.decryptionError ? { color: "red" } : {};
  const displayTitle = props.group.decryptionError
    ? "group name decrypted with errors, but you may still try to open it"
    : "";

  return (
    <div className="group" onClick={showGroupMenu} style={displayStyle} title={displayTitle}>
      {displayName}
    </div>
  )
}

export default Group;
