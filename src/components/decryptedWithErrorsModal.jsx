import React, { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import axios from "axios";
import { getApiUrl, getVerifier } from "../lib/utils";

import Modal from "react-bootstrap/Modal";
import Button from "react-bootstrap/Button";

function DecryptedWithErrorsModal(props) {

  const [errorMsg, setErrorMsg] = useState("");

  // Clear any error left over from a previous open/close cycle whenever the dialog is (re)shown.
  useEffect(() => {
    if (props.show) {
      setErrorMsg("");
    }
  }, [props.show]);

  const queryClient = useQueryClient();

  const deleteItemAction = (args) => {
    return axios
      .post(`${getApiUrl()}${args.url}`, args.args)
      .then((response) => {
        const result = response.data;

        if (result.status === "Ok") {
          props.onClose();
          return "Ok";
        }
        if (result.status === "login") {
          window.location.href = "expired.php";
          return;
        }
        setErrorMsg(result.status);
        return;
      })
      .catch((err) => {
        console.log(err);
        setErrorMsg("Server error. Please try again later");
      });
  }

  const deleteItemMutation = useMutation({
    mutationFn: deleteItemAction,
    onSuccess: data => {
      queryClient.invalidateQueries({ queryKey: ["userData"], exact: true })
    },
  })

  if (!props.show) {
    return null;
  }

  const onClose = () => {
    props.onClose(false);
  };

  const onDelete = () => {
    deleteItemMutation.mutate({
      url: 'delete.php', args: {
        vault: props.args.safe.id,
        verifier: getVerifier(),
        id: props.args.item._id,
      }
    });
  }

  let path = [];

  path = props.folder
    ? props.folder.path.map((e) => e[0]).join(" > ")
    : [];

  return (
    <Modal
      show={props.show}
      onHide={onClose}
      animation={false}
      centered
    >
      <div className="itemModalNav">
        <div className="itemModalPath">{path}</div>
        <div>
          <span
            style={{
              fontSize: "2rem",
              fontWeight: "400",
              position: "absolute",
              right: "0",
              marginRight: "20px",
              cursor: "pointer",
            }}
            onClick={props.onClose}
          >
            &#215;
          </span>
        </div>
      </div>
      <div className="ModalTitle h2">Decrypted with Errors</div>

      {errorMsg && (
        <>
          <Modal.Body>
            <div style={{ color: "red" }}>{errorMsg}</div>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={onClose}>
              Close
            </Button>
          </Modal.Footer>
        </>
      )}

      {(errorMsg == "") && (
        <>
          <Modal.Body>
            <p>
              This record's data is incomprehensible and cannot be displayed.
            </p>
            <p>
              The only available action is to delete this record.
            </p>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="danger" type="submit" onClick={onDelete}>
              Delete
            </Button>
          </Modal.Footer>
        </>
      )}
    </Modal >
  );
}

export default DecryptedWithErrorsModal;
